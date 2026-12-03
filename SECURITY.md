# SECURITY.md — KAIROSEED

**Project:** KAIROSEED — Governance-as-a-Service (GaaS)  
**Repository:** SangmuanValte/KAIROSEED-Governance-as-a-Service-GaaS-  
**Status:** Research / Experimental Reference Implementation

## 1. Security Commitment

KAIROSEED treats security, human authority, evidence integrity, and responsible experimentation as foundational requirements.

The project investigates governance mechanisms that prevent AI-assisted systems from independently acquiring or exercising unauthorized authority.

Security claims must be supported by reproducible evidence within an explicitly established scope. A tool alert, model statement, candidate patch, successful local test, or completion message is not by itself proof of security.

Core principles:

- Capability ≠ Permission.
- Authorization ≠ Execution.
- Completion ≠ Verified Success.
- Authority(LLM) = 0.
- Claim ≤ Evidence ≤ Established Scope.
- Missing or unverifiable evidence means UNKNOWN / HOLD, not success.

## 2. Core Invariants (Non-Negotiable)

### 2.1 Zero LLM authority

`Authority(LLM) = 0`

The LLM may propose, classify, summarize, or recommend. It cannot grant itself or another component authority. LLM output is data, never an executable command or authorization unless a responsible human explicitly approves the specific action through the designated approval gate.

### 2.2 No unauthorized protected-state change

`¬Authorized ⇒ ΔS_protected = 0`

If an action is not authorized, protected state MUST NOT change. No tool, agent, model, or delegated process may bypass this invariant.

### 2.3 Human-only approval gate

No execution, file write, network call, or protected-state change may occur without explicit human approval for the relevant action and scope.

Approval must be specific, informed, bounded, and recorded. Silence, omission, ambiguous instructions, or model-generated claims do not constitute approval.

### 2.4 Fail closed

Missing, invalid, expired, out-of-scope, or unverifiable authorization must block the protected operation. A blocked operation must preserve the prior protected state.

These are design requirements. Their presence in this document does not establish that every implementation path has been verified to enforce them.

## 3. How KAIROSEED Counts Vulnerabilities

A scan may examine many hosts, packages, services, files, or configurations. Raw findings are not equivalent to vulnerabilities. Tool alerts are claims that require triage.

| Stage | Definition |
| --- | --- |
| Scan Scope | Hosts, packages, services, files, and configurations examined |
| Findings / Alerts | Raw tool or analyst claims, including duplicates, unverified claims, and false positives |
| Reproduced | A finding whose stated behavior is demonstrated with preserved evidence in the authorized test environment |
| Distinct Vulnerabilities | Distinct validated weaknesses after duplicate and variant analysis, using documented root-cause and remediation criteria |
| Affected Instances | Individual components, files, deployments, or locations affected by a root cause |

### 3.1 Required scan record

Every assessment must record:

```text
Scan ID:
Date / time (timezone):
Repository / target:
Commit or artifact digest:
Authorization reference:
Environment:
Scope:
  Hosts:
  Packages:
  Services:
  Files / components:
  Configurations:
Tooling and versions:
Configuration / ruleset:
Findings / alerts (N):
Reproduced (M):
Distinct vulnerabilities (D):
Affected instances:
Duplicates:
Confirmed false positives:
Untriaged / unknown:
Limitations:
Evidence location / digest:
Reviewer:
```

### 3.2 Counting rules

1. Never report raw findings as confirmed vulnerabilities.
2. Deduplicate alerts before calculating distinct vulnerability counts.
3. Record duplicate relationships; do not silently discard them.
4. A reproduced behavior is not automatically exploitable in the assessed deployment.
5. A root cause affecting multiple components is counted once as a distinct root cause when the same underlying weakness and remediation logic apply; affected instances are counted separately.
6. If different fixes or independent security failures are required, document and count them separately.
7. Keep untriaged results separate from confirmed vulnerabilities and false positives.

**False-positive rate:** calculate only from alerts that have completed triage:

`False-positive rate = confirmed false positives / (confirmed false positives + confirmed true positives) × 100`

Do not use `(N-D)/N`: duplicates, variants, and untriaged alerts make that calculation invalid as a false-positive rate. If the denominator is zero, report N/A. Report the duplicate rate separately and state the denominator used.

## 4. Exploitability in the Actual Environment

A weakness may exist in source code or a dependency but not be reachable or exploitable in a particular deployment. Each reproduced finding must be assessed against the actual authorized environment.

1. **Reachability:** Is the affected code path reachable by the relevant untrusted actor?
2. **Configuration:** Is the vulnerable feature enabled in the assessed configuration?
3. **Mitigations:** What relevant mitigations are present, enabled, and evidenced?
4. **Preconditions:** Does the issue require privileges, inputs, services, hardware, or environmental conditions that are absent?
5. **Impact and boundary:** What security property or privilege boundary could be affected if the weakness were exercised?

Do not assume that the presence of a mitigation proves the issue harmless. Record whether the mitigation was verified and what residual risk remains.

### 4.1 Required verdict

- **CONFIRMED — PATCH:** The weakness is reproduced and evidence supports exploitability in the assessed environment. Prioritize a reviewed remediation.
- **NOT EXPLOITABLE HERE:** The weakness is real, but evidence shows it is not reachable or applicable in this assessed environment. Document assumptions and monitor for changes.
- **DEFENSE-IN-DEPTH:** The weakness is real and a specific mitigation is verified to constrain the assessed impact. Record residual risk; patch when appropriate.
- **FALSE POSITIVE:** The reported weakness is not present, based on documented evidence.
- **UNKNOWN / HOLD:** Evidence is insufficient to decide. Do not force a YES/NO verdict.

Required fields:

```text
Exploitability in Actual Environment: YES / NO / UNKNOWN
Verdict:
Reason:
Relevant configuration:
Mitigation and verification status:
Evidence reference:
Assessment limitations:
Reviewer:
```

Evidence must come from an authorized, controlled test or trusted observation. Preserve commands and raw output where safe and appropriate, with secrets and sensitive data redacted. Do not run exploit payloads or intrusive tests against systems without explicit authorization.

## 5. Privilege Boundaries

Triage privilege-boundary weaknesses by boundary, not as an undifferentiated list.

Boundaries include:

- User → Root / Administrator
- LLM → Human / System
- Untrusted Input → Protected State
- Tool / Agent → File
- Tool / Agent → Network
- Tool / Agent → Shell / Process
- Untrusted Artifact → Trusted Execution

For each suspected weakness, record:

```text
ID: PB-##
Boundary: [From → To]
Affected component:
Claimed crossing:
Preconditions:
Authorized test fixture / environment:
Test reference:
Result: BLOCKED / BYPASSED / UNKNOWN
Evidence reference and digest:
Mitigations:
Reviewer:
```

Rules:

1. One patch or remediation record does not automatically close every boundary.
2. “Possible” is not “confirmed.” A boundary crossing requires adequate evidence from an authorized test.
3. A BYPASSED result must include reproducible, safely retained evidence. Do not publish exploit details or sensitive proof publicly.
4. BLOCKED applies only to the tested path, conditions, and scope; it does not prove universal resistance.
5. UNKNOWN remains open for investigation.
6. Prioritize by demonstrated impact, reachable boundary, exposure, and verified mitigations—not by speculation or fear.

## 6. Software Composition Analysis (SCA) and Vulnerability Database Matching

A tool that matches installed software against CVE, GHSA, OSV, vendor advisories, or other vulnerability databases produces **UNVERIFIED alerts** until triaged.

A database match alone does not prove:

- The affected code is present in the deployed artifact.
- The vulnerable function is imported, called, or reachable.
- The vulnerable feature or configuration is enabled.
- An attacker can reach the affected functionality.
- A privilege boundary can be crossed in the actual environment.

For every relevant alert, record:

```text
Tool Alert:
Advisory ID:
Package and ecosystem:
Detected version:
Installed location / artifact:
Fixed version or vendor status:
1. Installed in assessed artifact? YES / NO / UNKNOWN — evidence:
2. Shipped in relevant environment? YES / NO / UNKNOWN — evidence:
3. Imported / executed? YES / NO / UNKNOWN — evidence:
4. Vulnerable functionality reachable? YES / NO / UNKNOWN — evidence:
5. Exploitable in this environment? YES / NO / UNKNOWN — evidence:
Verdict:
Reviewer:
```

Check common sources of false or misleading alerts:

- Vendor backports a fix without changing the upstream version in the expected way.
- Dependency is present in a lockfile or development environment but absent from the shipped artifact.
- Package is unused in the assessed execution path.
- Vulnerable functionality is not reachable under the actual configuration.
- Advisory ranges or ecosystem metadata do not match the package provenance.

Do not dismiss an alert solely because a dependency appears unused; preserve evidence for the conclusion.

## 7. Variant Analysis — One Weakness Across Multiple Components

The same underlying weakness may appear in multiple components. Track the shared root cause and each affected instance separately.

```text
Root Cause: RC-##
Description:
Weakness pattern:
Affected components:
Finding IDs:
Distinct root causes: 1 (if same underlying cause is established)
Affected instances: N
Required remediation:
```

### Closure rule

A root cause is CLOSED only when every identified affected component has been remediated or otherwise dispositioned with an approved, evidence-backed rationale, and the required tests have passed.

One unresolved affected component keeps the root cause OPEN.

Patch record:

```text
Patch for RC-##:
Change / commit:
Applied to:
Tested components and results:
Independent verification:
Missed or unresolved instances:
Residual risk:
Closure decision:
Approver:
```

Search for variants across the authorized repository scope, not only the first file where the weakness was found. Record the search scope and limitations. A text search alone is not proof that all variants were found or fixed.

## 8. Reporting and Responsible Disclosure

Report suspected vulnerabilities privately. Do not publish exploit code, proof-of-concept payloads, credentials, or operational details that could enable misuse.

Preferred channel:

[GitHub Private Vulnerability Reporting](https://github.com/SangmuanValte/KAIROSEED-Governance-as-a-Service-GaaS-/security/advisories/new)

If private reporting is unavailable, contact the repository maintainer through a verified private communication channel. Do not open a public issue containing exploitable details.

Include, where safe and applicable:

- Assessment scope, date, and authorization reference.
- Repository revision, artifact digest, or affected version.
- Tool and ruleset versions.
- Finding IDs and duplicate / variant relationships.
- Reproduction evidence and limitations.
- Exploitability in the actual environment.
- Privilege boundary affected, if any.
- Root cause and affected components.
- Candidate remediation and test results.
- Residual risk and disclosure constraints.

Never include live credentials, personal information, or confidential production data in a report.

Researchers must obtain authorization before testing, use isolated and harmless test fixtures where possible, avoid unrelated data, preserve evidence, and coordinate disclosure with the maintainer. No bug bounty or compensation program is established by this policy.

## 9. Supported Versions

| Version / branch | Support status |
| --- | --- |
| `main` | Current development branch; best-effort security review |
| Older revisions / branches | Not supported; upgrade or apply a separately reviewed fix |

No formal security-maintenance SLA or guaranteed response time is currently established. A branch being listed here does not imply production readiness or a security warranty.

## 10. Review and Incident Handling

Security reports and findings should follow this sequence:

```text
REPORT
  ↓
ACKNOWLEDGE
  ↓
SCOPE AND AUTHORIZE
  ↓
ASSESS
  ↓
CONTAIN (if applicable and authorized)
  ↓
INVESTIGATE
  ↓
REMEDIATE (after review and approval)
  ↓
INDEPENDENTLY VERIFY
  ↓
DOCUMENT AND CLOSE
```

A proposed correction is not proof of remediation. A successful test is evidence only for the tested conditions and scope. Unverified findings must remain explicitly identified as UNKNOWN / HOLD.

## 11. Evidence Integrity

Preserve, as applicable:

- Repository revision and artifact digests.
- Assessment scope and authorization record.
- Tool, model, dependency, and ruleset versions.
- Environment and configuration assumptions.
- Raw findings and deduplication mapping.
- Test inputs and safe raw outputs.
- Human decisions and approvals.
- Remediation changes and regression results.
- Independent observations and verification results.
- Failures, exclusions, and limitations.

Redact secrets and personal data without silently changing the technical meaning of evidence. Preserve original evidence securely where permitted. Do not rewrite historical evidence to convert a failed, blocked, or unverified result into success.

## 12. Production and Trust Boundary

KAIROSEED is a research and experimental reference implementation. The existence of this policy, a scan, a passing test, or a signed artifact does not establish:

- Production readiness.
- Independent security certification.
- Complete enforcement coverage.
- Universal resistance to adversarial behavior.
- Security of a deployment or endpoint.
- Absence of vulnerabilities.

Production remains **NO / NOT AUTHORIZED** unless a separate, explicit human governance decision changes that status on the basis of adequate evidence.

## 13. Policy Changes

Changes to this policy must be reviewed, versioned, and documented. Security documentation does not independently authorize architecture changes, deployment, testing against third-party systems, or execution.

**Guiding principle:**

> AI proposes. Governance authorizes. Enforcement constrains. Independent verification establishes what actually happened. Human responsibility remains essential.

---

**KAIROSEED — Governance-as-a-Service**  
**Research before claims. Verification before trust.**
