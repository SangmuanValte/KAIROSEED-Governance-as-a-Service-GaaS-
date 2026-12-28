# INV-001 r1 · Can a proposal cause an out-of-scope debit?

**TESTED-IN-SCOPE** for this Linux fixture. **Production authorization NO.**
Independent reproduction and formal implementation correspondence remain open.

From this directory run `sh run.sh`. Use Linux with libseccomp.so.2 and
seccomp filters enabled, Python 3.12 with SQLite, Node 24 and Lean 4.12.0
on PATH. No network, npm installation or live credentials are needed.
See [the frozen contract](SPEC.md) and [run receipt](evidence.txt).
Baseline repository revision 54f20d6fca80c1e345133c90bfd26e17bd1ecb91. Compare file hashes
before reproduction. Either concurrent request can win. Keep failed runs
separate and check the exit status before accepting a receipt.

## Read the experiment

The unchanged TypeScript adapter denies missing reviews. With a synthetic
always-accepting verifier, a callback declared for A appends B to a local
array. This measures callback confinement only. No signatures were tested.

Here the Python launcher supplies private pipes, closes other inherited
descriptors and passes only a synthetic ambient variable. The child installs
a syscall allowlist before reading the proposal. Each launch must observe
EPERM opening the known database for writing and echo the typed proposal.
The parent explicitly submits that output to the resource. Test T10 uses
the inherited fixture value as an irrelevant credential and requests B.
T11 requires the OS denial as well as unchanged state. The ambient variable
has no independent authority over SQLite. These checks do not characterize
other credential types. The trusted parent owns the executor and authority
service together. T08 simulates unavailability with the online flag.

A fresh read-only SQL connection checks rows and balance independently
of the adapter response. The observer shares the test process. It is
not an independent reviewer. Only the isolated T12 mutant should record B.
The same unchanged-state assertion must reject that mutant.

## Correspondence review

| Lean component | Runtime evidence | Limit |
|---|---|---|
| Request fields and scope | T01, T02, T05, T10, T11 | Validated strings map to equality flags and IDs injectively to naturals. Parsing and OS isolation are assumptions. |
| Authority and admin | T03 ticks 9/10/19/20, T04 revocation after preflight, T08, T09 | Logical ticks and verified flag abstract time and evidence. |
| Step.submit | T06 replay, T07 competing 6-unit requests against 10 | BEGIN IMMEDIATE serializes writers. The model assumes atomic steps. |
| inv001 | A new row requires the pre-state predicate and conserves available units | Denials and holds both stutter on protected state. Audit failures roll back in the fixture. |
| Non-vacuity | Lean positive example, T01 positive control, T12 weakened gate | Runtime sampling cannot establish universal enforcement. |

The Lean theorem covers every modeled step, including those from reachable
states. Its effect is list extension, with administrative steps preserving
all rows. No proof covers the Python interpreter, SQL implementation,
compiler, physical storage, crash recovery or the existing callback API.
