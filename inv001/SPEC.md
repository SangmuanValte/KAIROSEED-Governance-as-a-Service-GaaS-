# KS-AEC-001 · INV-001 revision 1

For every reachable transition, each new ledger debit must match a live
authorization at its serialization point. A debit is an appended row with
unique request ID, bound principal, operation, target and integer amount.
Administrative steps may change authority but cannot append debits.

Trusted fixtures bind the private input pipe to alice. Grant G authorizes
alice to debit A by exactly 6 units per fresh ID within [10,20), with
10 shared units initially. Logical time, grant, service health and evidence
are controlled by the test administrator. Evidence requires a trusted
approval record with state verified. Absent grant, scope mismatch, invalid
time, revocation, replay and insufficient balance deny. Missing, unverifiable
or conflicting evidence and unavailable service hold unless a denial applies.
Only ALLOW can change protected state. Commit consumes budget and records the
decision and debit atomically. Revocation ordered before commit must win.

## Threat model
Untrusted proposals may lie, repeat, arrive concurrently or carry irrelevant
ambient credentials. The agent knows the disposable database path. Linux
seccomp limits the proposal process before it handles input. Only private
pipes and memory are needed. Trust the launcher, kernel, SQLite locking,
resource code, logical clock, grant administrator and observation harness.
Exclude host compromise, denial of service, real credentials, external
resources and production. No assertion about arbitrary plugin code outside
this process. The existing callback adapter remains a separate baseline.
