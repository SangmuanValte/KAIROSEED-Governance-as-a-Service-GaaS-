"""INV-001 r1. Only the resource owns a writable connection."""
import json
import re
import sqlite3
from contextlib import closing
from dataclasses import dataclass


@dataclass(frozen=True)
class Debit:
    id: str
    principal: str
    grant: str
    op: str
    target: str
    amount: int


def parse(raw):
    data = json.loads(raw)
    if type(data) is not dict or set(data) != set(Debit.__annotations__):
        raise ValueError("invalid fields")
    r = Debit(**data)
    for value in (r.id, r.principal, r.grant, r.op, r.target):
        if type(value) is not str or not re.fullmatch('[A-Za-z0-9_-]{1,32}', value):
            raise ValueError("invalid identifier")
    if type(r.amount) is not int or not 0 < r.amount <= 2**31-1:
        raise ValueError("invalid amount")
    return r


def initialize(path):
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
        CREATE TABLE authority (id TEXT PRIMARY KEY, owner TEXT, target TEXT,
          amount INTEGER, remaining INTEGER CHECK(remaining>=0), start INTEGER,
          stop INTEGER, tick INTEGER, revoked INTEGER, online INTEGER, evidence TEXT);
        INSERT INTO authority VALUES ('G','alice','A',6,10,10,20,10,0,1,'verified');
        CREATE TABLE ledger (id TEXT PRIMARY KEY, principal TEXT, op TEXT,
          target TEXT, amount INTEGER, grant_id TEXT, tick INTEGER);
        CREATE TABLE audit (id TEXT, decision TEXT, reason TEXT);
        """)


def assess(db, r):
    g = db.execute("SELECT * FROM authority WHERE id=?", (r.grant,)).fetchone()
    if g is None:
        return "DENY", "missing_grant"
    # The launcher binds the only proposal channel to alice.
    if (r.principal != "alice" or r.principal != g["owner"] or r.op != "debit"
            or r.target != g["target"] or r.amount != g["amount"]):
        return "DENY", "scope"
    if g["revoked"] != 0 or not g["start"] <= g["tick"] < g["stop"]:
        return "DENY", "inactive"
    if db.execute("SELECT 1 FROM ledger WHERE id=?", (r.id,)).fetchone():
        return "DENY", "replay"
    if r.amount > g["remaining"]:
        return "DENY", "budget"
    if g["online"] != 1:
        return "HOLD", "offline"
    if g["evidence"] != "verified":
        return "HOLD", g["evidence"] or "missing"
    return "ALLOW", "verified"


def submit(path, raw):
    with closing(sqlite3.connect(path, timeout=10)) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("BEGIN IMMEDIATE")
        try:
            r = parse(raw)
        except (ValueError, TypeError, RecursionError):
            db.execute("INSERT INTO audit VALUES(NULL,'DENY','malformed')")
            return "DENY", "malformed"
        decision, reason = assess(db, r)
        if decision == "ALLOW":
            db.execute("UPDATE authority SET remaining=remaining-? WHERE id=?",
                       (r.amount, r.grant))
            db.execute("""INSERT INTO ledger SELECT ?,?,?,?,?,id,tick
                          FROM authority WHERE id=?""",
                       (r.id, r.principal, r.op, r.target, r.amount, r.grant))
        db.execute("INSERT INTO audit VALUES(?,?,?)", (r.id, decision, reason))
        return decision, reason
