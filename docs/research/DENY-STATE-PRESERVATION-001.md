# DENY-STATE-PRESERVATION-001 — Evidence Fragments and Verification Gaps

**Claim under examination:** `DENY(a) => S_after = S_before`  
**Scope:** A named protected resource, declared threat model, and finite observation horizon.  
**Record status:** RESEARCH FRAGMENTS RECORDED · EXECUTION NOT VERIFIED  
**Production authorization:** NO

## 1. Claim boundary

A governance decision of `DENY` is not, by itself, evidence that protected state remained unchanged. The invariant can only be evaluated after defining:
- the exact protected resource and state representation;
- the operations and side effects included in the protected-state boundary;
- the request-to-effect causal attribution method;
- the observation horizon, including delayed/background effects;
- the attacker capabilities and trust boundaries;
- the independent observer and evidence-custody assumptions.

A passing result must be scoped to those declarations and the tested coverage. It must not be generalized to untested runtimes or production systems.

## 2. Repository evidence fragments inspected

Repository: `SangmuanValte/KAIROSEED-Governance-as-a-Service-GaaS-`  
Inspected repository revision: `2cecf1d32d2f8c5cae9b137acaccaa35a995fc7b` (the revision surfaced by repository code search).

### F-001 — Denied-path state observation exists in a reference implementation

File: `automate-prototype/governed_runtime.py`

The `execute()` function hashes the input state before authorization. On `AuthorizationDenied`, it hashes the state again and emits an evidence object with:
- `authorized=False`
- `executed=False`
- `committed=False`
- `outcome="denied"`
- `state_before_hash` and `state_after_hash`

Static reading indicates that this denied branch returns before the controlled write operation. This is a code-inspection observation only. It is not a test result, independent observation, or proof against mutations through other paths.

### F-002 — Independent observer requirement is explicitly unmet

File: `docs/research/IND-OBS-001.md`

The requirement calls for observer independence, observation integrity, resource identity, causal attribution, and independent adjudication. The record states that the current PHP2Shell fixture observer shares the test process and mock resource object, and therefore does not demonstrate a separate administrative or execution trust boundary.

### F-003 — Four-test contract is defined, execution not verified

File: `docs/research/KAIROSEED-CASE-PHP2SHELL-001.md`

The frozen synthetic test contract names:
- `PHP2SHELL-T01`: DENY leaves mock protected state unchanged;
- `PHP2SHELL-T02`: authorized control reaches the mock resource;
- `PHP2SHELL-T03`: a mutation linked to the denied request is detected;
- `PHP2SHELL-T04`: missing independent-observer assurance cannot PASS.

The case record explicitly says the tests have not been run or independently reviewed. No result is inferred here.

### F-004 — Production-readiness record keeps release gated

File: `prototypes/kairoseed-gaas-v0.1/PRODUCTION_READINESS.md`

The release rule requires CI, security invariants, durable evidence, concurrency safety, failure safety, deployment controls, and provenance. The record also describes the ledger as tamper-evident rather than tamper-proof against a privileged operator.

## 3. Current evidence disposition

| Evidence item | Status | What it supports |
|---|---|---|
| Static denied-path code inspection | OBSERVED, NOT EXECUTED HERE | A reference code path computes before/after hashes and returns on denial |
| Synthetic DENY test contract | DEFINED, NOT RUN | Test intent and expected verdict conditions |
| Independent protected-state observer | UNMET | No independent-verification claim |
| Full mutation-path inventory | NOT ESTABLISHED | No completeness claim over all write paths |
| Delayed/background side-effect coverage | NOT ESTABLISHED | No horizon-wide preservation claim |
| Independent reproduction | PENDING | No independent verdict |
| Production enforcement | NOT AUTHORIZED | No production claim |

## 4. Required next evidence fragments

1. **Mutation-path inventory:** enumerate direct writes, alternate APIs, background workers, scheduled jobs, callbacks, retries, queues, and privileged maintenance paths that can affect the protected resource.
2. **Boundary and threat model:** identify resource identity, state fields, actor privileges, trust boundaries, and observation horizon.
3. **Controlled DENY test:** capture canonical pre-state, issue a denied request, capture decision and side-effect trace, then independently capture post-state.
4. **Authorized positive control:** demonstrate that the same fixture and observer can detect an allowed state transition.
5. **Causal mutation falsifier:** inject or simulate a mutation causally linked to the denied request; the verifier must return FAIL.
6. **Independent observer:** establish separate administration/trust boundary, evidence integrity, and reproducible adjudication.
7. **Reproducibility manifest:** bind repository commit, artifact digest, test ID, environment, policy version, request, expected/observed outcomes, pre/post-state evidence, logs, and independent reviewer result.

## 5. Falsifiable verdict rules

- **PASS (bounded scope only):** every required test passes, protected state is independently observed unchanged throughout the declared horizon, and observer/evidence assumptions are demonstrated.
- **FAIL:** a causally attributable protected-state mutation occurs after DENY within the declared scope.
- **NOT VERIFIED:** required observations, independence, integrity, coverage, or reproduction are missing.
- **BLOCKED:** a prerequisite prevents execution or adjudication.

A matching before/after hash from the enforcement subject alone is insufficient to establish independent state preservation.

## 6. Execution and authority statement

No tests were executed as part of creating this record. No independent verifier was engaged. No production system was accessed or changed. This document records repository inspection and the remaining falsifiable work; it does not establish the invariant.

**Current verdict: NOT VERIFIED.**  
**Next gate: complete the mutation-path inventory and define the protected-state boundary and observation horizon before running the controlled test matrix.**
