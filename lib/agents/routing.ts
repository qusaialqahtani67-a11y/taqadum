// Pure server-side derivation/routing functions for the six agents. These
// exist so that exam, subject, language, and namespace are always computed
// from a trusted agentId (looked up in lib/agents/registry.ts) rather than
// accepted as separate fields on a request body — a client (or a
// compromised/careless caller) can claim any exam/subject/namespace it
// wants, but those claims are never consulted for anything security- or
// isolation-relevant.
//
// No I/O here — safe to unit test directly.

import {
  agentSupportsLanguage,
  deriveNamespace,
  getAgentDefinition,
  isAgentId,
  isSaatOnlySourceLabel,
  type AgentId,
  type AgentLanguage,
  type AgentSubject,
  type Exam,
} from "@/lib/agents/registry";

export type RoutingRejectionReason =
  | "invalid_agent_id"
  | "invalid_language"
  | "unsupported_language_for_agent"
  | "einstein_source_is_saat_only";

export type AgentRoutingResult =
  | {
      ok: true;
      agentId: AgentId;
      exam: Exam;
      subject: AgentSubject;
      language: AgentLanguage;
      namespace: string;
    }
  | {
      ok: false;
      reason: RoutingRejectionReason;
      /**
       * True when the rejected input must be quarantined rather than merely
       * declined — set for the Einstein_2027-on-a-GAT-agent case. Quarantine
       * means: store/flag it as rejected input for review, never silently
       * drop it and never auto-correct its exam/subject to make it fit.
       */
      quarantine: boolean;
    };

/**
 * Resolves the full server-side routing context for a document/chunk from
 * nothing but an agentId, a language, and (optionally) a source label. Any
 * other exam/subject/namespace fields a caller might submit alongside these
 * must be discarded before calling this function — they play no part here.
 */
export function resolveAgentRouting(input: {
  agentId: unknown;
  language: unknown;
  sourceLabel?: string | null;
}): AgentRoutingResult {
  if (!isAgentId(input.agentId)) {
    return { ok: false, reason: "invalid_agent_id", quarantine: false };
  }
  const agentId = input.agentId;

  if (input.language !== "ar" && input.language !== "en") {
    return { ok: false, reason: "invalid_language", quarantine: false };
  }
  const language = input.language;

  if (!agentSupportsLanguage(agentId, language)) {
    return { ok: false, reason: "unsupported_language_for_agent", quarantine: false };
  }

  const agent = getAgentDefinition(agentId);

  if (input.sourceLabel && isSaatOnlySourceLabel(input.sourceLabel) && agent.exam !== "SAAT") {
    // Never relabel: we do not swap this document onto a SAAT agent on the
    // caller's behalf. It is rejected against the GAT agent it was actually
    // targeted at, and flagged for quarantine.
    return { ok: false, reason: "einstein_source_is_saat_only", quarantine: true };
  }

  return {
    ok: true,
    agentId,
    exam: agent.exam,
    subject: agent.subject,
    language,
    namespace: deriveNamespace(agentId, language),
  };
}

/**
 * Defense-in-depth check for retrieval call sites: confirms a namespace
 * about to be queried is actually the one owned by (agentId, language),
 * rather than trusting a namespace value threaded in from elsewhere in the
 * call stack. Retrieval code should construct the namespace itself via
 * deriveNamespace(); this is a last-line assertion, not the primary guard.
 */
export function assertNamespaceOwnedByAgent(
  namespace: string,
  agentId: AgentId,
  language: AgentLanguage,
): boolean {
  if (!agentSupportsLanguage(agentId, language)) return false;
  return namespace === deriveNamespace(agentId, language);
}

/**
 * The retrieval filter every knowledge-base query must apply. Built only
 * from registry data — there is deliberately no parameter for a caller to
 * pass in a different namespace, exam, or subject.
 */
export interface RetrievalFilter {
  agentId: AgentId;
  exam: Exam;
  subject: AgentSubject;
  language: AgentLanguage;
  namespace: string;
}

export function buildRetrievalFilter(agentId: AgentId, language: AgentLanguage): RetrievalFilter {
  const agent = getAgentDefinition(agentId);
  if (!agentSupportsLanguage(agentId, language)) {
    throw new Error(`Agent "${agentId}" does not serve language "${language}"`);
  }
  return {
    agentId,
    exam: agent.exam,
    subject: agent.subject,
    language,
    namespace: deriveNamespace(agentId, language),
  };
}

/** True if two agents could ever legitimately share a namespace (they never should — used by isolation tests). */
export function agentsShareAnyNamespace(a: AgentId, b: AgentId): boolean {
  const agentA = getAgentDefinition(a);
  const agentB = getAgentDefinition(b);
  const namespacesA = new Set(agentA.languages.map((language) => deriveNamespace(a, language)));
  return agentB.languages.some((language) => namespacesA.has(deriveNamespace(b, language)));
}
