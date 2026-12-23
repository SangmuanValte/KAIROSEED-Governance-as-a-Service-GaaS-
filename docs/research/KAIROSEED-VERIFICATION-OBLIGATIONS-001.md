# KAIROSEED Five Verification Obligations

**Artifact ID:** KAIROSEED-VER-OBLIGATIONS-001  
**Status:** PROPOSED RESEARCH SPECIFICATION  
**Canonical status:** NON-CANONICAL; no canonical invariant is amended  
**Verification status:** NOT VERIFIED  
**Implementation status:** PROPOSED  
**Production authorization:** NO  
**Deployment authorization:** NO

## 1. Purpose

This document defines five obligations for deciding when a bounded execution claim may be recorded as **VERIFIED**.

The purpose is to prevent capability, authorization, execution, and verification from being collapsed into a single success value.

> **Capability ≠ Authorization ≠ Execution ≠ Verification.**

A system's ability to perform an operation does not authorize it. Authorization does not establish that the operation occurred. An execution report does not establish that the resulting state is correct.

This is a research specification. It is not a proof that the repository implementation satisfies these obligations.

## 2. Definition of VERIFIED

A claim may be marked **VERIFIED** only when sufficient evidence supports that specific claim against a named specification, verification method, and declared scope.

Let:

- (C): the precise claim under review;
- (S): the applicable specification and version;
- (E): the evidence set;
- (M): the verification method and version;
- (B): the declared boundary, assumptions, and exclusions.

The intended acceptance rule is:

```text
VERIFIED(C, S, E, M, B)
  iff all applicable verification obligations pass
      and the evidence supports C within B.
```

This is a specification of the acceptance decision, not a claim that evidence can establish universal correctness. Every use of VERIFIED must identify the claim and its boundary.

## 3. Five verification obligations

### V1 — Identity and provenance

**Question:** Can the evidence be attributed to the correct actor, operation, execution instance, and system revision?

The verification record must bind, as applicable:

- authenticated principal and relevant key or credential identifier;
- proposal and operation identifiers;
- canonical operation or parameter digest;
- execution-instance or transaction identifier;
- implementation, policy, and specification versions;
- evidence source, timestamp, and provenance.

**Acceptance condition:** The evidence being examined is demonstrably associated with the operation and execution instance named by the claim. Caller-supplied labels alone are not proof of authenticated identity.

**Failure disposition:** A missing, ambiguous, or mismatched binding is NOT VERIFIED or INCONCLUSIVE; it is not silently repaired by inference.

### V2 — Authorization binding

**Question:** Did the exact operation that crossed the execution boundary have valid authorization for the relevant actor, resource, action, parameters, scope, and time?

The authorization evidence must establish:

- authenticated subject;
- permitted action and target resource;
- parameter or operation binding where required;
- scope and constraints;
- validity interval, freshness, and revocation state;
- policy version and decision provenance;
- enforcement at the consequential execution boundary.

**Acceptance condition:** The executed operation matches a valid authorization grant in all required dimensions. A prior ALLOW decision is insufficient if the grant expired, was revoked, or no longer matches at the execution boundary.

**Failure disposition:** A mismatch or invalid grant rejects the authorization claim. Missing or unavailable authorization evidence blocks verification.

### V3 — Execution establishment

**Question:** What actually happened?

Evidence must distinguish among:

- request accepted;
- operation started;
- operation reported complete;
- operation failed;
- outcome uncertain;
- resulting effect independently observed.

A return value, queue acknowledgement, application log, or executor self-report is not by itself proof that the intended external effect occurred.

**Acceptance condition:** The evidence establishes the relevant execution event and its outcome with an observation method appropriate to the claim. For distributed or asynchronous operations, the method must account for partial completion, retries, duplicate effects, and uncertain outcomes.

**Failure disposition:** An uncertain outcome remains HOLD/INCONCLUSIVE pending reconciliation. Do not infer success from a timeout or infer total failure from a lost acknowledgement.

### V4 — Specification satisfaction

**Question:** Does the observed result satisfy the specification?

The specification must identify, as applicable:

- preconditions;
- permitted transition relation;
- postconditions;
- safety invariants that must hold throughout execution;
- liveness or completion requirements, where claimed;
- tolerated failures and recovery semantics.

For a state transition:

```text
S_pre --operation--> S_post
```

A final-state claim may require:

```text
S_post |= Postcondition
```

A trace-safety claim additionally requires every relevant state in the execution trace to satisfy the invariant:

```text
forall state in execution_trace, Invariant(state)
```

Final-state correctness does not establish trace correctness. A system may recover to an acceptable final state after violating an invariant during execution. If the specification requires continuous safety, that trace violates the specification even when the final state passes its postcondition.

**Acceptance condition:** All postconditions and all applicable trace invariants named by the claim are supported by observed or formally established evidence.

**Failure disposition:** An observed counterexample is FAILED/REJECTED for the affected claim. Missing trace or state evidence is NOT VERIFIED, not a pass.

### V5 — Evidence integrity, completeness, and verifier independence

**Question:** Is the evidence trustworthy and sufficient for an appropriately independent examination?

The verification record must identify:

- evidence items and their provenance;
- integrity controls (for example, cryptographic digests and authenticated signatures where appropriate);
- missing records, exclusions, and known collection gaps;
- the verification procedure and its version;
- verifier identity and relationship to the executor;
- access controls and observation paths relevant to independence;
- reproducibility information and limitations.

A hash can help detect changes to bytes; it does not prove that the underlying statement is true. A signature can attribute a statement to a key; it does not prove that the statement is correct. Independence is a property of the verifier's authority, access, and observation path, not merely a different software module or name.

**Acceptance condition:** Evidence integrity and completeness are adequate for the claim, and any claimed independent verification is performed through an observation path sufficiently separate from the executor to examine the relevant facts without relying solely on executor-controlled assertions.

**Failure disposition:** Tampering, material incompleteness, or dependence that defeats the claimed independence prevents VERIFIED status. Record the specific limitation.

## 4. Verification outcome vocabulary

Do not collapse these outcomes into a Boolean SUCCESS value.

| Outcome | Meaning |
|---|---|
| **VERIFIED** | The named claim is supported by sufficient evidence within its declared scope. |
| **REJECTED** | Evidence establishes that the named claim is false or a required acceptance condition is violated. |
| **INCONCLUSIVE** | Available evidence cannot establish acceptance or rejection. |
| **NOT VERIFIED** | Verification has not been completed or sufficient evidence has not been supplied. |
| **BLOCKED** | A required prerequisite prevents the verification activity from proceeding. |

Execution status is a separate field. For example, an operation may be reported COMPLETED while its correctness remains NOT VERIFIED.

## 5. Claim-specific acceptance record

A verification result should be represented as a structured record, not an unqualified success flag.

Illustrative schema (not an implemented repository interface):

```json
{
  "claim_id": "claim-001",
  "claim": "The authorized operation produced the specified state transition",
  "specification_id": "spec-001",
  "specification_version": "1",
  "scope": "declared test environment and operation instance",
  "capability": "AVAILABLE",
  "authorization": "ALLOW",
  "execution": "REPORTED_COMPLETED",
  "verification": "NOT_VERIFIED",
  "obligations": {
    "identity_provenance": "NOT_VERIFIED",
    "authorization_binding": "NOT_VERIFIED",
    "execution_establishment": "NOT_VERIFIED",
    "specification_satisfaction": "NOT_VERIFIED",
    "evidence_integrity_independence": "NOT_VERIFIED"
  },
  "evidence_refs": [],
  "limitations": ["No independent post-state observation supplied"]
}
```

The example deliberately does not produce SUCCESS. A later VERIFIED result must link the evidence and method supporting each applicable obligation.

## 6. Derived success rule

The following is a necessary-condition rule for a bounded verified-success claim:

```text
VERIFIED_SUCCESS(C) implies:
  CapabilityEstablished
  AND AuthorizationBound
  AND ExecutionEstablished
  AND SpecificationSatisfied
  AND EvidenceAdequate
```

This implication does not mean that a status string proves its own predicates. Each predicate requires a separately inspectable basis. The five obligations must refer to the same claim, operation, execution instance, specification version, and declared scope.

If any required obligation is UNKNOWN, INCONCLUSIVE, NOT VERIFIED, or BLOCKED, the system must not emit VERIFIED_SUCCESS.

## 7. Relationship to existing KAIROSEED artifacts

This specification complements, and does not replace:

- `docs/EVIDENCE.md` — event schema and independent observer procedure;
- `docs/ADAPTER.md` — authorization and execution boundary;
- `docs/THREAT_MODEL.md` — adversarial cases for the authorization-to-execution boundary;
- `docs/research/KAIROSEED-FIVE-SEAT-AUTHORIZATION-MODEL-001.md` — role separation and audit obligations.

The five obligations here concern the assurance basis for a particular execution claim. They do not assert that the five-seat model, adapter, or runtime has already satisfied them.

## 8. Open research questions

1. Which evidence sources are authoritative for each protected resource and operation type?
2. How should the verifier establish trace completeness when events can be lost, reordered, or withheld?
3. What degree of independence is required for each assurance level and threat model?
4. How should concurrent, retried, compensated, or partially completed operations be represented?
5. Which properties can be proved in a formal model, and which require runtime observation or hardware-backed evidence?
6. How should the system bind specification versions and policy versions to each verification record?

## 9. Current disposition

- Specification: PROPOSED.
- Five obligations: DEFINED FOR RESEARCH.
- Implementation: NOT ESTABLISHED BY THIS DOCUMENT.
- Formal proof: NOT PROVIDED.
- Runtime verification: NOT PROVIDED.
- Independent audit: NOT PROVIDED.
- Production authorization: NO.
- Deployment authorization: NO.

> **Claim ≤ Evidence ≤ Established Scope.**

**A verifier may establish only the claim that the evidence, method, assumptions, and observation boundary actually support.**
