import assert from "node:assert/strict";
import test from "node:test";
import {
  AGENT_IDS,
  deriveNamespace,
  listAllNamespaces,
  type AgentId,
} from "../lib/agents/registry.ts";
import {
  agentsShareAnyNamespace,
  assertNamespaceOwnedByAgent,
  buildRetrievalFilter,
  resolveAgentRouting,
} from "../lib/agents/routing.ts";
import {
  MAX_AGENT_PDF_BYTES,
  deriveInitialReviewStatus,
  isEligibleForRetrieval,
  isSafeFilename,
  validateCitation,
  validatePdfUpload,
} from "../lib/agents/validation.ts";

test("all six agents own unique namespaces and every pair is isolated", () => {
  const namespaces = listAllNamespaces();
  assert.equal(namespaces.length, 10); // 4 bilingual SAAT agents + 2 single-language GAT agents
  assert.equal(new Set(namespaces.map((entry) => entry.namespace)).size, namespaces.length);

  for (let left = 0; left < AGENT_IDS.length; left += 1) {
    for (let right = left + 1; right < AGENT_IDS.length; right += 1) {
      assert.equal(agentsShareAnyNamespace(AGENT_IDS[left], AGENT_IDS[right]), false);
    }
  }
});

test("Einstein_2027 is accepted only by SAAT and quarantined when targeted at GAT", () => {
  const saat = resolveAgentRouting({
    agentId: "saat-physics",
    language: "ar",
    sourceLabel: "Einstein_2027",
  });
  assert.equal(saat.ok, true);

  for (const agentId of ["gat-arabic", "gat-english"] as const) {
    const rejected = resolveAgentRouting({
      agentId,
      language: agentId === "gat-arabic" ? "ar" : "en",
      sourceLabel: "Einstein_2027",
    });
    assert.deepEqual(rejected, {
      ok: false,
      reason: "einstein_source_is_saat_only",
      quarantine: true,
    });
  }
});

test("GAT Arabic and GAT English reject each other's language and namespaces", () => {
  assert.equal(resolveAgentRouting({ agentId: "gat-arabic", language: "en" }).ok, false);
  assert.equal(resolveAgentRouting({ agentId: "gat-english", language: "ar" }).ok, false);
  assert.equal(
    assertNamespaceOwnedByAgent(deriveNamespace("gat-english", "en"), "gat-arabic", "ar"),
    false,
  );
});

test("retrieval filters are derived from agent identity, not client exam or subject claims", () => {
  const filter = buildRetrievalFilter("saat-chemistry", "en");
  assert.deepEqual(filter, {
    agentId: "saat-chemistry",
    exam: "SAAT",
    subject: "chemistry",
    language: "en",
    namespace: "saat.chemistry.en",
  });
});

test("invalid agent IDs and languages are rejected", () => {
  assert.deepEqual(resolveAgentRouting({ agentId: "saat-magic", language: "en" }), {
    ok: false,
    reason: "invalid_agent_id",
    quarantine: false,
  });
  assert.deepEqual(resolveAgentRouting({ agentId: "saat-biology", language: "fr" }), {
    ok: false,
    reason: "invalid_language",
    quarantine: false,
  });
});

test("translated English is never initially approved and only approved chunks are retrievable", () => {
  assert.equal(deriveInitialReviewStatus("translated", "approved"), "pending");
  assert.equal(deriveInitialReviewStatus("machine_translated", "approved"), "pending");
  assert.equal(deriveInitialReviewStatus("original", "approved"), "approved");
  assert.equal(isEligibleForRetrieval({ reviewStatus: "pending" }), false);
  assert.equal(isEligibleForRetrieval({ reviewStatus: "approved" }), true);
});

test("citations require exactly one valid page or timestamp", () => {
  assert.equal(validateCitation({ page: 3 }).ok, true);
  assert.equal(validateCitation({ timestampSeconds: 12.5 }).ok, true);
  assert.equal(validateCitation({}).ok, false);
  assert.equal(validateCitation({ page: 1, timestampSeconds: 0 }).ok, false);
  assert.equal(validateCitation({ page: 0 }).ok, false);
  assert.equal(validateCitation({ timestampSeconds: -1 }).ok, false);
});

test("PDF validation supports Arabic filenames while blocking traversal and invalid files", () => {
  assert.equal(isSafeFilename("كتاب الفيزياء 2027.pdf"), true);
  assert.equal(isSafeFilename("biology-notes.PDF"), true);
  assert.equal(isSafeFilename("../secrets.pdf"), false);
  assert.equal(isSafeFilename("folder/file.pdf"), false);
  assert.equal(validatePdfUpload({ mimeType: "application/pdf", byteSize: 1, filename: "كيمياء.pdf" }).ok, true);
  assert.equal(validatePdfUpload({ mimeType: "text/plain", byteSize: 1, filename: "notes.pdf" }).ok, false);
  assert.equal(validatePdfUpload({ mimeType: "application/pdf", byteSize: MAX_AGENT_PDF_BYTES + 1, filename: "notes.pdf" }).ok, false);
});

test("no SAAT agent can own any GAT namespace", () => {
  const saatAgents = AGENT_IDS.filter((id) => id.startsWith("saat-"));
  const gatAgents = AGENT_IDS.filter((id) => id.startsWith("gat-"));
  for (const saat of saatAgents) {
    for (const gat of gatAgents) {
      assert.equal(agentsShareAnyNamespace(saat as AgentId, gat as AgentId), false);
    }
  }
});
