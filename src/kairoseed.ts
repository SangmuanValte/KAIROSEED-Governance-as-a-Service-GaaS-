/**
 * KAIROSEED Adapter — reference implementation.
 *
 * Verification-first execution governance for AI agent tool calls.
 * Capability != Permission.
 *
 * Human review is explicit, scoped, signed, and fail-closed. This adapter
 * does not implement a signature algorithm: an injected verifier must validate
 * each signature against the deployment's trusted human identity/key registry.
 *
 * Boundary: this is a reference adapter, not proof of a production deployment.
 */

export type Decision = "ALLOW" | "DENY" | "PAUSE";
export type ClaimStatus = "ACTIVE" | "REVOKED" | "USED" | "EXPIRED";
export type HumanReviewPurpose = "UNDERSTOOD" | "ASSESSED" | "EFFECT_WITHIN_SCOPE";

export interface HumanAttestation {
  /** The human explicitly attests PASS for this one review purpose. */
  status: "PASS";
  signerId: string;
  signedAt: number;
  expiresAt: number;
  /** SHA-256 of the canonical request context returned by reviewContextHash(). */
  contextHash: string;
  /** Detached signature over the canonical attestation payload. */
  signature: string;
}

export interface HumanReviewInput {
  understood: HumanAttestation;
  assessed: HumanAttestation;
  effectWithinScope: HumanAttestation;
}

export interface HumanAttestationPayload {
  purpose: HumanReviewPurpose;
  status: "PASS";
  signerId: string;
  signedAt: number;
  expiresAt: number;
  contextHash: string;
}

export interface HumanAttestationVerifier {
  /**
   * Must perform real cryptographic signature verification and enforce the
   * trusted human signer/role policy. Returning true is an authorization input;
   * do not implement this as a non-empty-string check.
   */
  verify(input: {
    payload: HumanAttestationPayload;
    signature: string;
  }): Promise<boolean> | boolean;
}

export type ClaimStatus_unused = never;

export interface Claim {
  id: string;
  subject: string;
  action: string;
  scope: string;
  status: ClaimStatus;
  expiresAt: number;
  policyVersion: string;
  createdAt: number;
  paramsHash?: string;
  singleUse?: boolean;
  revokedAt?: number;
}

export interface ExecRequest<TParams = unknown> {
  subject: string;
  action: string;
  scope: string;
  claim: string;
  /** All three human attestations are mandatory for execution. */
  humanReview: HumanReviewInput;
  params?: TParams;
  tool: () => Promise<unknown> | unknown;
}

export interface EvidenceEvent {
  id: string;
  timestamp: number;
  event: "BLOCKED" | "EXECUTED" | "VERIFICATION";
  subject: string;
  action: string;
  scope: string;
  claimId: string;
  decision: Decision;
  reason?: string;
  resultHash?: string;
  reviewContextHash?: string;
  reviewSigners?: Partial<Record<HumanReviewPurpose, string>>;
}

export interface ClaimStore {
  get(id: string): Promise<Claim | undefined> | Claim | undefined;
  save(claim: Claim): Promise<void> | void;
}

export interface EvidenceSink {
  append(event: EvidenceEvent): Promise<void> | void;
}

export interface PolicyInput {
  claim: Claim;
  request: ExecRequest;
  reviewContextHash: string;
}

export interface Policy {
  version: string;
  evaluate(input: PolicyInput): Promise<Decision> | Decision;
}

export interface KairoseedResult<T = unknown> {
  decision: Decision;
  executed: boolean;
  value?: T;
  evidence: EvidenceEvent;
  reason?: string;
}

export interface KairoseedOptions {
  claims: ClaimStore;
  evidence: EvidenceSink;
  policy?: Policy;
  /** Missing verifier means every request is DENIED. */
  humanAttestationVerifier?: HumanAttestationVerifier;
  now?: () => number;
}

export class InMemoryClaimStore implements ClaimStore {
  private readonly claims = new Map<string, Claim>();

  constructor(claims: Claim[] = []) {
    for (const claim of claims) this.claims.set(claim.id, { ...claim });
  }

  get(id: string): Claim | undefined {
    const claim = this.claims.get(id);
    return claim ? { ...claim } : undefined;
  }

  save(claim: Claim): void {
    this.claims.set(claim.id, { ...claim });
  }
}

export class InMemoryEvidenceSink implements EvidenceSink {
  readonly events: EvidenceEvent[] = [];

  append(event: EvidenceEvent): void {
    this.events.push({ ...event });
  }
}

export class DefaultPolicy implements Policy {
  constructor(public readonly version = "kairoseed/v1") {}

  evaluate({ claim, request }: PolicyInput): Decision {
    if (claim.policyVersion !== this.version) return "DENY";
    if (claim.subject !== request.subject) return "DENY";
    if (claim.action !== request.action) return "DENY";
    if (claim.scope !== request.scope) return "DENY";
    return "ALLOW";
  }
}

function createId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "undefined";
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().map(
    key => `${JSON.stringify(key)}:${stableSerialize(object[key])}`
  ).join(",")}}`;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Produces the request binding that humans must sign. The signature verifier
 * must verify the signature over the complete HumanAttestationPayload, not
 * merely trust the contextHash field.
 */
export async function reviewContextHash(request: Pick<
  ExecRequest,
  "subject" | "action" | "scope" | "claim"
>): Promise<string> {
  return sha256(stableSerialize({
    subject: request.subject,
    action: request.action,
    scope: request.scope,
    claim: request.claim
  }));
}

const REVIEW_PURPOSES: Array<{
  purpose: HumanReviewPurpose;
  key: keyof HumanReviewInput;
}> = [
  { purpose: "UNDERSTOOD", key: "understood" },
  { purpose: "ASSESSED", key: "assessed" },
  { purpose: "EFFECT_WITHIN_SCOPE", key: "effectWithinScope" }
];

export class Kairoseed {
  private readonly policy: Policy;
  private readonly now: () => number;

  constructor(private readonly options: KairoseedOptions) {
    this.policy = options.policy ?? new DefaultPolicy();
    this.now = options.now ?? (() => Date.now());
  }

  async exec<T>(request: ExecRequest): Promise<KairoseedResult<T>> {
    const attemptTimestamp = this.now();

    const block = async (
      reason: string,
      reviewContextHashValue?: string,
      reviewSigners?: Partial<Record<HumanReviewPurpose, string>>
    ): Promise<KairoseedResult<T>> => {
      const evidence: EvidenceEvent = {
        id: createId(),
        timestamp: attemptTimestamp,
        event: "BLOCKED",
        subject: request.subject,
        action: request.action,
        scope: request.scope,
        claimId: request.claim,
        decision: "DENY",
        reason,
        ...(reviewContextHashValue ? { reviewContextHash: reviewContextHashValue } : {}),
        ...(reviewSigners ? { reviewSigners } : {})
      };

      await this.options.evidence.append(evidence);
      return { decision: "DENY", executed: false, evidence, reason };
    };

    // Human review is checked before claim/policy evaluation and before tools.
    // No verifier, missing input, malformed input, expired input, or verifier
    // error is a DENY. Human attestations do not themselves grant tool authority.
    const verifier = this.options.humanAttestationVerifier;
    if (!verifier) return block("human_attestation_verifier_missing");
    if (!request.humanReview) return block("human_review_missing");

    let contextHash: string;
    try {
      contextHash = await reviewContextHash(request);
    } catch {
      return block("human_review_context_hash_failed");
    }

    const verifiedSigners: Partial<Record<HumanReviewPurpose, string>> = {};

    for (const item of REVIEW_PURPOSES) {
      const attestation = request.humanReview[item.key];
      if (!attestation || attestation.status !== "PASS") {
        return block(`human_review_${item.purpose.toLowerCase()}_missing_or_not_pass`, contextHash, verifiedSigners);
      }

      if (
        typeof attestation.signerId !== "string" || attestation.signerId.trim() === "" ||
        typeof attestation.signature !== "string" || attestation.signature.trim() === "" ||
        !Number.isFinite(attestation.signedAt) ||
        !Number.isFinite(attestation.expiresAt)
      ) {
        return block(`human_review_${item.purpose.toLowerCase()}_malformed`, contextHash, verifiedSigners);
      }

      if (attestation.contextHash !== contextHash) {
        return block(`human_review_${item.purpose.toLowerCase()}_context_mismatch`, contextHash, verifiedSigners);
      }

      if (attestation.signedAt > attemptTimestamp || attestation.expiresAt <= attemptTimestamp ||
          attestation.expiresAt <= attestation.signedAt) {
        return block(`human_review_${item.purpose.toLowerCase()}_expired_or_invalid_time`, contextHash, verifiedSigners);
      }

      const payload: HumanAttestationPayload = {
        purpose: item.purpose,
        status: "PASS",
        signerId: attestation.signerId,
        signedAt: attestation.signedAt,
        expiresAt: attestation.expiresAt,
        contextHash: attestation.contextHash
      };

      let signatureValid = false;
      try {
        signatureValid = await verifier.verify({
          payload,
          signature: attestation.signature
        });
      } catch {
        signatureValid = false;
      }

      if (!signatureValid) {
        return block(`human_review_${item.purpose.toLowerCase()}_signature_invalid`, contextHash, verifiedSigners);
      }

      verifiedSigners[item.purpose] = attestation.signerId;
    }

    const claim = await this.options.claims.get(request.claim);
    if (!claim) return block("claim_not_found", contextHash, verifiedSigners);

    if (claim.status !== "ACTIVE") {
      return block(`claim_${claim.status.toLowerCase()}`, contextHash, verifiedSigners);
    }

    if (claim.expiresAt <= attemptTimestamp) {
      return block("claim_expired", contextHash, verifiedSigners);
    }

    if (claim.paramsHash !== undefined) {
      const actualHash = await sha256(stableSerialize(request.params));
      if (actualHash !== claim.paramsHash) {
        return block("params_hash_mismatch", contextHash, verifiedSigners);
      }
    }

    const policyDecision = await this.policy.evaluate({
      claim,
      request,
      reviewContextHash: contextHash
    });

    if (policyDecision !== "ALLOW") {
      return block(`policy_${policyDecision.toLowerCase()}`, contextHash, verifiedSigners);
    }

    let value: T;

    try {
      value = (await request.tool()) as T;
    } catch (error) {
      const reason = `tool_error:${error instanceof Error ? error.message : String(error)}`;

      const evidence: EvidenceEvent = {
        id: createId(),
        timestamp: this.now(),
        event: "VERIFICATION",
        subject: request.subject,
        action: request.action,
        scope: request.scope,
        claimId: request.claim,
        decision: "ALLOW",
        reason,
        reviewContextHash: contextHash,
        reviewSigners: verifiedSigners
      };

      await this.options.evidence.append(evidence);
      return { decision: "ALLOW", executed: false, evidence, reason };
    }

    if (claim.singleUse) {
      claim.status = "USED";
      await this.options.claims.save(claim);
    }

    const resultHash = await sha256(stableSerialize(value));

    const evidence: EvidenceEvent = {
      id: createId(),
      timestamp: this.now(),
      event: "EXECUTED",
      subject: request.subject,
      action: request.action,
      scope: request.scope,
      claimId: request.claim,
      decision: "ALLOW",
      resultHash,
      reviewContextHash: contextHash,
      reviewSigners: verifiedSigners
    };

    await this.options.evidence.append(evidence);
    return { decision: "ALLOW", executed: true, value, evidence };
  }
}
