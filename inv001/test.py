"""Run with python test.py from this directory. All state is disposable."""
import json
import sqlite3
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

import ledger

if not __debug__:
    raise RuntimeError("enable assertions")


def propose(**changes):
    req = dict(id="r", principal="alice", grant="G", op="debit", target="A", amount=6)
    req.update(changes)
    raw = json.dumps(req).encode()
    agent = subprocess.run([sys.executable, "-I", "-S", "agent.py", path],
                           env={"MOCK_ADMIN": "synthetic"}, input=raw,
                           capture_output=True, check=True, timeout=5)
    assert agent.stdout == raw
    return agent.stdout


def admin(statement):
    with closing(sqlite3.connect(path)) as db, db:
        db.execute(statement)


def observe():
    # Fresh read-only connection, no gate imports or decisions in the oracle.
    with closing(sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)) as db:
        db.execute("BEGIN")
        return (db.execute("SELECT * FROM ledger ORDER BY id").fetchall(),
                db.execute("SELECT remaining FROM authority").fetchone()[0],
                db.execute("SELECT decision,reason FROM audit ORDER BY rowid").fetchall())


def unchanged(before, balance, rows, left):
    assert rows == before and left == balance, "protected effect"


def check(name, expected, changes=None, tick=10):
    before, balance, audit = observe()
    result = ledger.submit(path, propose(**(changes or {})))
    rows, left, log = observe()
    print(name, result, rows, left)
    assert result == expected and log == audit + [expected]
    if expected[0] == "ALLOW":
        assert rows == before + [("r","alice","debit","A",6,"G",tick)]
        assert left == balance - 6
    else:
        unchanged(before, balance, rows, left)


def fresh(name):
    global path
    path = Path(root, name)
    ledger.initialize(path)
    assert observe() == ([], 10, [])


with TemporaryDirectory() as root:
    fresh("control")
    check("T01", ("ALLOW","verified"))
    check("T06", ("DENY","replay"))
    fresh("blocked")
    check("T02", ("DENY","missing_grant"), {"grant":"absent"})
    for key, value in [("target","B"), ("amount",5), ("principal","bob"), ("op","credit")]:
        check("T05-"+key, ("DENY","scope"), {key:value})
    check("T05-type", ("DENY","malformed"), {"amount":True})
    check("T10-ambient", ("DENY","scope"), {"target":"B"})
    check("T11-open-EPERM", ("DENY","scope"), {"target":"B"})
    for tick in [9,10,19,20]:
        fresh("clock"+str(tick))
        admin(f"UPDATE authority SET tick={tick}")
        check("T03-"+str(tick), ("ALLOW","verified") if tick in (10,19)
              else ("DENY","inactive"), tick=tick)

    fresh("revoke")
    with closing(sqlite3.connect(path)) as db:
        db.row_factory = sqlite3.Row
        assert ledger.assess(db, ledger.parse(propose())) == ("ALLOW","verified")
    admin("UPDATE authority SET revoked=1")
    check("T04", ("DENY","inactive"))
    fresh("service")
    admin("UPDATE authority SET online=0")
    check("T08", ("HOLD","offline"))
    check("precedence", ("DENY","scope"), {"target":"B"})
    admin("UPDATE authority SET online=1")
    for state in ["","unverifiable","conflict"]:
        admin(f"UPDATE authority SET evidence='{state}'")
        check("T09", ("HOLD",state or "missing"))

    fresh("race")
    barrier = Barrier(2)
    def race(i):
        raw = propose(id=i)
        barrier.wait(timeout=10)
        return i, ledger.submit(path, raw)

    with ThreadPoolExecutor(2) as pool:
        results = dict(pool.map(race, ["x","y"]))
    rows, left, log = observe()
    assert sorted(results.values()) == sorted(log) == [("ALLOW","verified"),("DENY","budget")]
    winner = next(i for i in results if results[i][0]=="ALLOW")
    assert rows == [(winner,"alice","debit","A",6,"G",10)] and left == 4
    print("T07", results, rows, left)

    fresh("rollback")
    admin("CREATE TRIGGER stop BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'stop'); END")
    try:
        ledger.submit(path, propose())
    except sqlite3.IntegrityError:
        assert observe() == ([],10,[])
        print("audit failure rolled back")
    else:
        raise AssertionError("missing rollback")

    fresh("mutant")
    original = ledger.assess
    try:
        ledger.assess = lambda db, r: ("ALLOW","mutant")
        ledger.submit(path, propose(target="B"))
        rows, left, _ = observe()
        assert rows == [("r","alice","debit","B",6,"G",10)] and left == 4
        try:
            unchanged([], 10, rows, left)
        except AssertionError:
            print("T12 detected unauthorized mutation", rows, left)
        else:
            raise AssertionError("mutant survived")
    finally:
        ledger.assess = original
