// Central, typed registry for TAQADUM's four SAAT study agents. No I/O, no
// "server-only" import — this is pure data + pure lookup functions, safe to
// unit test directly and safe to import from both server and (if ever
// needed) client code for display purposes.
//
// This registry is the single source of truth for which exam, subject,
// languages, and retrieval namespaces each agent owns. Every other module
// (routing, validation, API routes, pages) must derive those facts by
// looking up an agentId here — never by trusting a client-submitted exam,
// subject, or namespace field. See lib/agents/routing.ts.
//
// The active domain is SAAT-only. GAT (gat-arabic, gat-english,
// verbal_quantitative) has been retired from the active registry; the
// LEGACY_GAT_AGENT_IDS list below exists only so routing can recognize and
// quarantine misdirected GAT-labeled requests, never to serve them.

export const EXAMS = ["SAAT"] as const;
export type Exam = (typeof EXAMS)[number];

export const AGENT_LANGUAGES = ["ar", "en"] as const;
export type AgentLanguage = (typeof AGENT_LANGUAGES)[number];

export const AGENT_SUBJECTS = ["mathematics", "physics", "biology", "chemistry"] as const;
export type AgentSubject = (typeof AGENT_SUBJECTS)[number];

export const AGENT_IDS = [
  "saat-mathematics",
  "saat-physics",
  "saat-biology",
  "saat-chemistry",
] as const;
export type AgentId = (typeof AGENT_IDS)[number];

export function isAgentId(value: unknown): value is AgentId {
  return typeof value === "string" && (AGENT_IDS as readonly string[]).includes(value);
}

/** Retired GAT agent IDs, kept only so routing can detect and quarantine them — never a valid AgentId. */
export const LEGACY_GAT_AGENT_IDS = ["gat-arabic", "gat-english"] as const;

export function isLegacyGatAgentId(value: unknown): boolean {
  return typeof value === "string" && (LEGACY_GAT_AGENT_IDS as readonly string[]).includes(value);
}

export interface AgentDefinition {
  id: AgentId;
  exam: Exam;
  subject: AgentSubject;
  /** Languages this specific agent serves. Every active SAAT agent serves both. */
  languages: readonly AgentLanguage[];
  displayName: { ar: string; en: string };
}

/**
 * Source labels that may only ever be attached to SAAT agents. "Einstein_2027"
 * is SAAT-only reference material — a document or chunk carrying this label
 * that targets a retired GAT agent ID must be rejected/quarantined, never
 * relabelled to a different exam to make it fit. See lib/agents/routing.ts.
 */
export const SAAT_ONLY_SOURCE_LABELS = ["Einstein_2027"] as const;
export type SaatOnlySourceLabel = (typeof SAAT_ONLY_SOURCE_LABELS)[number];

export function isSaatOnlySourceLabel(value: unknown): value is SaatOnlySourceLabel {
  return typeof value === "string" && (SAAT_ONLY_SOURCE_LABELS as readonly string[]).includes(value);
}

export const AGENT_REGISTRY: Readonly<Record<AgentId, AgentDefinition>> = {
  "saat-mathematics": {
    id: "saat-mathematics",
    exam: "SAAT",
    subject: "mathematics",
    languages: ["ar", "en"],
    displayName: { ar: "التحصيلي - الرياضيات", en: "SAAT Mathematics" },
  },
  "saat-physics": {
    id: "saat-physics",
    exam: "SAAT",
    subject: "physics",
    languages: ["ar", "en"],
    displayName: { ar: "التحصيلي - الفيزياء", en: "SAAT Physics" },
  },
  "saat-chemistry": {
    id: "saat-chemistry",
    exam: "SAAT",
    subject: "chemistry",
    languages: ["ar", "en"],
    displayName: { ar: "التحصيلي - الكيمياء", en: "SAAT Chemistry" },
  },
  "saat-biology": {
    id: "saat-biology",
    exam: "SAAT",
    subject: "biology",
    languages: ["ar", "en"],
    displayName: { ar: "التحصيلي - الأحياء", en: "SAAT Biology" },
  },
} as const;

export function getAgentDefinition(agentId: AgentId): AgentDefinition {
  return AGENT_REGISTRY[agentId];
}

export function listAgentDefinitions(): readonly AgentDefinition[] {
  return AGENT_IDS.map((id) => AGENT_REGISTRY[id]);
}

/** Whether `language` is one this agent actually serves. All active agents serve both "ar" and "en". */
export function agentSupportsLanguage(agentId: AgentId, language: AgentLanguage): boolean {
  return AGENT_REGISTRY[agentId].languages.includes(language);
}

/**
 * The retrieval namespace this agent+language pair owns. Namespaces are
 * derived purely from registry data (`${exam}.${subject}.${language}`,
 * lower-cased) so they can never be supplied or overridden by a caller.
 * Uniqueness across all agent/language pairs is enforced by test coverage,
 * not by this function — see tests/agents-registry.test.ts.
 */
export function deriveNamespace(agentId: AgentId, language: AgentLanguage): string {
  const agent = AGENT_REGISTRY[agentId];
  if (!agentSupportsLanguage(agentId, language)) {
    throw new Error(`Agent "${agentId}" does not serve language "${language}"`);
  }
  return `${agent.exam.toLowerCase()}.${agent.subject}.${language}`;
}

/** All namespaces this agent owns (one per supported language). */
export function deriveAgentNamespaces(agentId: AgentId): readonly string[] {
  const agent = AGENT_REGISTRY[agentId];
  return agent.languages.map((language) => deriveNamespace(agentId, language));
}

/** Every namespace across every agent, each guaranteed to map back to exactly one (agentId, language) pair. */
export function listAllNamespaces(): readonly { agentId: AgentId; language: AgentLanguage; namespace: string }[] {
  return AGENT_IDS.flatMap((agentId) =>
    AGENT_REGISTRY[agentId].languages.map((language) => ({
      agentId,
      language,
      namespace: deriveNamespace(agentId, language),
    })),
  );
}
