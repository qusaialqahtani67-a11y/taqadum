import assert from "node:assert/strict";
import test from "node:test";
import {
  AGENT_IDS,
  deriveNamespace,
  listAllNamespaces,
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

test("the active registry is exactly four SAAT agents", () => {
  assert.equal(AGENT_IDS.length, 4);
  assert.deepEqual(
    [...AGENT_IDS].sort(),
    ["saat-biology", "saat-chemistry", "saat-mathematics", "saat-physics"],
  );
  for (const agentId of AGENT_IDS) {
    assert.equal(agentId.startsWith("saat-"), true);
    assert.equal(agentId.startsWith("gat-"), false);
  }
});

test("every agent owns unique ar/en namespaces and every pair is isolated", () => {
  const namespaces = listAllNamespaces();
  assert.equal(namespaces.length, 8); // 4 SAAT agents x 2 languages each

  for (const agentId of AGENT_IDS) {
    assert.deepEqual(
      listAllNamespaces()
        .filter((entry) => entry.agentId === agentId)
        .map((entry) => entry.language)
        .sort(),
      ["ar", "en"],
    );
  }

  assert.equal(new Set(namespaces.map((entry) => entry.namespace)).size, namespaces.length);

  for (let left = 0; left < AGENT_IDS.length; left += 1) {
    for (let right = left + 1; right < AGENT_IDS.length; right += 1) {
      assert.equal(agentsShareAnyNamespace(AGENT_IDS[left], AGENT_IDS[right]), false);
    }
  }
});

test("Einstein_2027 is accepted by every SAAT agent", () => {
  for (const agentId of AGENT_IDS) {
    for (const language of ["ar", "en"] as const) {
      const result = resolveAgentRouting({ agentId, language, sourceLabel: "Einstein_2027" });
      assert.equal(result.ok, true);
    }
  }
});

test("GAT-labeled requests are rejected and quarantined, never receiving Einstein data", () => {
  for (const agentId of ["gat-arabic", "gat-english"]) {
    for (const language of ["ar", "en"] as const) {
      // Without a source label: still rejected and quarantined, not silently 404'd.
      assert.deepEqual(resolveAgentRouting({ agentId, language }), {
        ok: false,
        reason: "gat_agent_retired",
        quarantine: true,
      });

      // Carrying SAAT-only Einstein_2027 data: rejected and quarantined, never
      // relabelled onto a SAAT agent and never allowed through as GAT content.
      assert.deepEqual(
        resolveAgentRouting({ agentId, language, sourceLabel: "Einstein_2027" }),
        { ok: false, reason: "gat_agent_retired", quarantine: true },
      );
    }
  }
});

test("verbal_quantitative is not a valid subject and gat-* IDs are not valid agent IDs", () => {
  assert.equal((AGENT_IDS as readonly string[]).includes("gat-arabic"), false);
  assert.equal((AGENT_IDS as readonly string[]).includes("gat-english"), false);
  assert.equal(resolveAgentRouting({ agentId: "verbal_quantitative", language: "ar" }).ok, false);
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

test("namespace ownership assertion rejects a legacy GAT namespace against any SAAT agent", () => {
  assert.equal(assertNamespaceOwnedByAgent("gat.verbal_quantitative.ar", "saat-mathematics", "ar"), false);
  assert.equal(assertNamespaceOwnedByAgent(deriveNamespace("saat-physics", "en"), "saat-physics", "en"), true);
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
