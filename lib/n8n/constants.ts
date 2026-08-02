// Shared enums/constants for the TAQADUM n8n knowledge-base pipeline.
// Keep in sync with supabase/migrations/20260728000000_taqadum_knowledge_base.sql.

export const DATASETS = [
  "english_verbal",
  "english_math",
  "arabic_verbal",
  "arabic_math",
] as const;

export type Dataset = (typeof DATASETS)[number];

export function isDataset(value: unknown): value is Dataset {
  return typeof value === "string" && (DATASETS as readonly string[]).includes(value);
}

export const DATASET_LANGUAGE: Record<Dataset, "en" | "ar"> = {
  english_verbal: "en",
  english_math: "en",
  arabic_verbal: "ar",
  arabic_math: "ar",
};

export const DATASET_SUBJECT: Record<Dataset, "verbal" | "math"> = {
  english_verbal: "verbal",
  english_math: "math",
  arabic_verbal: "verbal",
  arabic_math: "math",
};

// Target library size per dataset (see project brief). Used only for progress
// reporting percentages — never as a hard cap on ingestion.
export const TARGET_VIDEOS_PER_DATASET = 1000;

export const TRANSCRIPT_STATUSES = [
  "pending",
  "available",
  "unavailable",
  "failed",
  "restricted",
  "processed",
] as const;
export type TranscriptStatus = (typeof TRANSCRIPT_STATUSES)[number];

export const PROCESSING_STATUSES = [
  "discovered",
  "classifying",
  "classified",
  "rejected",
  "transcribing",
  "extracting",
  "embedding",
  "completed",
  "failed",
] as const;
export type ProcessingStatus = (typeof PROCESSING_STATUSES)[number];

export const REVIEW_STATUSES = ["pending", "approved", "rejected", "needs_review"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const JOB_STATUSES = [
  "queued",
  "running",
  "completed",
  "failed",
  "retrying",
  "skipped",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const IMPORT_RUN_STATUSES = ["running", "completed", "failed", "cancelled"] as const;
export type ImportRunStatus = (typeof IMPORT_RUN_STATUSES)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

// Retry policy shared by the retry-failed-jobs workflow and /api/internal/jobs/retry.
export const DEFAULT_MAX_ATTEMPTS = 3;
export const RETRY_BACKOFF_BASE_MINUTES = 10; // attempt 1 -> 10m, attempt 2 -> 20m, attempt 3 -> 40m

// Safety caps enforced by /api/internal/youtube/search.
export const MAX_DISCOVERY_TARGET = 200;
export const MAX_PAGES_PER_QUERY = 5;
export const DEFAULT_MINIMUM_SCORE = 55;

// Workflow names used consistently across processing_jobs.workflow_name and
// workflow_events.workflow_name so the retry workflow can route jobs correctly.
export const WORKFLOW_NAMES = {
  discovery: "taqadum-01-youtube-discovery",
  classification: "taqadum-02-video-classification",
  transcript: "taqadum-03-transcript-processing",
  extraction: "taqadum-04-knowledge-extraction",
  embedding: "taqadum-05-embedding-storage",
  retry: "taqadum-06-retry-failed-jobs",
  progress: "taqadum-07-import-progress-report",
  retrieval: "taqadum-08-student-question-retrieval",
} as const;

// A knowledge unit is auto-"approved" for embedding/retrieval once the AI
// extraction confidence clears this bar; below it, units sit as
// "needs_review" so low-confidence material never reaches students without
// a human (or a future stronger model pass) confirming it. This keeps the
// pipeline fully automated end-to-end while still gating quality.
export const CONFIDENCE_APPROVAL_THRESHOLD = 60;

// Per-route in-memory rate limits (see lib/n8n/rate-limit.ts for caveats).
export const RATE_LIMITS = {
  youtubeSearch: { limit: 6, windowMs: 60_000 },
  classify: { limit: 60, windowMs: 60_000 },
  transcriptCheck: { limit: 60, windowMs: 60_000 },
  transcriptProcess: { limit: 30, windowMs: 60_000 },
  extract: { limit: 20, windowMs: 60_000 },
  embed: { limit: 20, windowMs: 60_000 },
  jobsRetry: { limit: 10, windowMs: 60_000 },
  tutorRetrieve: { limit: 30, windowMs: 60_000 },
} as const;

// How many high-confidence knowledge units to feed the tutor per question.
export const RETRIEVAL_MATCH_COUNT = 5;
export const RETRIEVAL_MIN_CONFIDENCE = 50;
