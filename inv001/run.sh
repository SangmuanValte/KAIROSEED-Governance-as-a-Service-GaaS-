#!/bin/sh
set -eu
cd "$(dirname "$0")"
echo 'KS-AEC-001 INV-001 r1'
uname -smr
python3 -c 'import sqlite3,platform; print("Python",platform.python_version(),"SQLite",sqlite3.sqlite_version)'
node --version
lean --version
sha256sum SPEC.md agent.py ledger.py test.py Invariant.lean baseline.mjs ../src/kairoseed.ts run.sh
node --disable-warning=ExperimentalWarning --experimental-transform-types baseline.mjs
python3 -B test.py
lean Invariant.lean
echo 'PASS within fixture scope'
