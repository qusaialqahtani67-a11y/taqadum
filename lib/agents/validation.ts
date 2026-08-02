// Pure validation rules for agent documents/chunks: translation/review-status
// gating, citation shape, and PDF upload constraints. No I/O — safe to unit
// test directly. Checksum hashing uses node:crypto but only over bytes
// already held in memory, so it stays a pure function of its input.

import { createHash } from "node:crypto";

export const TRANSLATION_STATUSES = ["original", "translated", "machine_translated"] as const;
export type TranslationStatus = (typeof TRANSLATION_STATUSES)[number];

export const AGENT_REVIEW_STATUSES = ["pending", "approved", "rejected", "needs_review"] as const;
export type AgentReviewStatus = (typeof AGENT_REVIEW_STATUSES)[number];

/**
 * Decides the review status a new document/chunk actually gets, regardless
 * of what a caller requested. Translated or machine-translated content
 * (this is how most GAT English / SAAT English material starts life, since
 * source material is authored in Arabic) can never be created as
 * pre-approved — it always starts "pending" until a human review step
 * explicitly approves it. Only original-language content honors the
 * caller's requested status.
 */
export function deriveInitialReviewStatus(
  translationStatus: TranslationStatus,
  requestedReviewStatus: AgentReviewStatus,
): AgentReviewStatus {
  if (translationStatus !== "original") return "pending";
  return requestedReviewStatus;
}

/**
 * The single gate every retrieval query must apply: only approved content
 * is ever eligible, full stop. Combined with deriveInitialReviewStatus above,
 * this is what makes "translation-review gating" actually hold — translated
 * English content is structurally unable to reach students until a human
 * approval flips reviewStatus to "approved".
 */
export function isEligibleForRetrieval(chunk: { reviewStatus: AgentReviewStatus }): boolean {
  return chunk.reviewStatus === "approved";
}

export type Citation = { page: number } | { timestampSeconds: number };

export type CitationRejectionReason =
  | "exactly_one_of_page_or_timestamp_required"
  | "page_must_be_positive_integer"
  | "timestamp_must_be_nonnegative_finite";

/**
 * Every chunk must cite either a page number (PDF sources) or an elapsed
 * timestamp in seconds (time-based sources) — never both, never neither.
 */
export function validateCitation(input: {
  page?: number | null;
  timestampSeconds?: number | null;
}): { ok: true; citation: Citation } | { ok: false; reason: CitationRejectionReason } {
  const hasPage = input.page !== undefined && input.page !== null;
  const hasTimestamp = input.timestampSeconds !== undefined && input.timestampSeconds !== null;

  if (hasPage === hasTimestamp) {
    return { ok: false, reason: "exactly_one_of_page_or_timestamp_required" };
  }

  if (hasPage) {
    if (!Number.isInteger(input.page) || (input.page as number) < 1) {
      return { ok: false, reason: "page_must_be_positive_integer" };
    }
    return { ok: true, citation: { page: input.page as number } };
  }

  if (!Number.isFinite(input.timestampSeconds) || (input.timestampSeconds as number) < 0) {
    return { ok: false, reason: "timestamp_must_be_nonnegative_finite" };
  }
  return { ok: true, citation: { timestampSeconds: input.timestampSeconds as number } };
}

// --- PDF upload constraints --------------------------------------------

export const AGENT_PDF_MIME_TYPE = "application/pdf";
export const MAX_AGENT_PDF_BYTES = 50 * 1024 * 1024; // 50 MiB

// Unicode letters/numbers are allowed so Arabic educational filenames remain intact.
// Path separators, traversal segments, control characters, and overlong names are rejected.
export function isSafeFilename(filename: string): boolean {
  const normalized = filename.normalize("NFC");
  if (normalized.length < 5 || normalized.length > 160) return false;
  if (!normalized.toLowerCase().endsWith(".pdf")) return false;
  if (normalized.startsWith(".")) return false;
  if (normalized.includes("..")) return false;
  if (normalized.includes("/") || normalized.includes("\\")) return false;
  if (/[\u0000-\u001F\u007F]/u.test(normalized)) return false;
  return normalized.slice(0, -4).trim().length > 0;
}

export type PdfUploadRejectionReason =
  | "mime_type_must_be_application_pdf"
  | "empty_file"
  | "file_too_large"
  | "unsafe_filename";

export function validatePdfUpload(input: {
  mimeType: string;
  byteSize: number;
  filename: string;
}): { ok: true } | { ok: false; reason: PdfUploadRejectionReason } {
  if (input.mimeType !== AGENT_PDF_MIME_TYPE) {
    return { ok: false, reason: "mime_type_must_be_application_pdf" };
  }
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0) {
    return { ok: false, reason: "empty_file" };
  }
  if (input.byteSize > MAX_AGENT_PDF_BYTES) {
    return { ok: false, reason: "file_too_large" };
  }
  if (!isSafeFilename(input.filename)) {
    return { ok: false, reason: "unsafe_filename" };
  }
  return { ok: true };
}

/** Sha256 hex digest, used as both a content checksum and an idempotency key for re-registration. */
export function computeSha256Hex(bytes: Uint8Array | Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
