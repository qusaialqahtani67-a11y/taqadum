import type {
  Dataset,
  Difficulty,
  ImportRunStatus,
  JobStatus,
  ProcessingStatus,
  ReviewStatus,
  TranscriptStatus,
} from "@/lib/n8n/constants";

// Hand-written row types mirroring supabase/migrations/20260728000000_taqadum_knowledge_base.sql.
// If the schema changes, update this file (and, if you provision a Supabase CLI
// project, prefer `supabase gen types typescript` as the long-term source of truth).

export interface VideoSourceRow {
  id: string;
  external_video_id: string;
  source_type: "youtube";
  source_url: string;
  embed_url: string;
  title: string;
  description: string | null;
  channel_name: string | null;
  channel_id: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  published_at: string | null;
  detected_language: "en" | "ar" | "unknown" | null;
  dataset: Dataset;
  subject: "verbal" | "math" | null;
  primary_topic: string | null;
  secondary_topics: string[];
  matched_query: string | null;
  relevance_score: number | null;
  educational_quality_score: number | null;
  transcript_status: TranscriptStatus;
  processing_status: ProcessingStatus;
  review_status: ReviewStatus;
  is_embeddable: boolean;
  is_public: boolean;
  error_message: string | null;
  transcript_segments: TranscriptSegmentJson[];
  transcript_language: string | null;
  transcript_source: string | null;
  created_at: string;
  updated_at: string;
}

export interface TranscriptSegmentJson {
  text: string;
  startSeconds: number;
  endSeconds: number;
}

export interface KnowledgeUnitRow {
  id: string;
  source_video_id: string;
  dataset: Dataset;
  language: "en" | "ar";
  subject: "verbal" | "math";
  topic: string;
  subtopic: string | null;
  knowledge_type: string;
  title: string;
  explanation: string;
  structured_steps: unknown[];
  formula: string | null;
  variables: Record<string, unknown>;
  normal_method: Record<string, unknown>;
  fastest_method: Record<string, unknown>;
  alternative_method: Record<string, unknown>;
  when_to_use: string | null;
  limitations: string | null;
  common_mistakes: unknown[];
  exam_traps: unknown[];
  example_summary: string | null;
  difficulty: Difficulty;
  confidence_score: number;
  source_timestamp_start: number | null;
  source_timestamp_end: number | null;
  review_status: ReviewStatus;
  is_indexed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProcessingJobRow {
  id: string;
  source_video_id: string | null;
  workflow_name: string;
  dataset: Dataset;
  status: JobStatus;
  attempt_count: number;
  max_attempts: number;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error_message: string | null;
  next_retry_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImportRunRow {
  id: string;
  dataset: Dataset;
  target_count: number;
  discovered_count: number;
  accepted_count: number;
  rejected_count: number;
  duplicate_count: number;
  processed_count: number;
  knowledge_units_count: number;
  embedding_count: number;
  status: ImportRunStatus;
  last_cursor: string | null;
  api_requests: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowEventRow {
  id: string;
  workflow_name: string;
  event_type: string;
  entity_id: string | null;
  payload: Record<string, unknown>;
  success: boolean;
  error_message: string | null;
  created_at: string;
}

export interface KnowledgeEmbeddingRow {
  id: string;
  knowledge_unit_id: string;
  source_video_id: string;
  dataset: Dataset;
  language: "en" | "ar";
  subject: "verbal" | "math";
  topic: string | null;
  subtopic: string | null;
  knowledge_type: string | null;
  difficulty: string | null;
  confidence_score: number | null;
  source_url: string | null;
  source_timestamp_start: number | null;
  source_timestamp_end: number | null;
  embedding_model: string;
  embedding: number[];
  created_at: string;
}

/** Row shape returned by the `taqadum_match_knowledge` Postgres function. */
export interface KnowledgeMatchRow {
  knowledge_unit_id: string;
  source_video_id: string;
  topic: string | null;
  subtopic: string | null;
  knowledge_type: string | null;
  title: string;
  explanation: string;
  formula: string | null;
  normal_method: Record<string, unknown>;
  fastest_method: Record<string, unknown>;
  alternative_method: Record<string, unknown>;
  when_to_use: string | null;
  limitations: string | null;
  common_mistakes: unknown[];
  exam_traps: unknown[];
  difficulty: string;
  confidence_score: number;
  source_url: string | null;
  source_timestamp_start: number | null;
  source_timestamp_end: number | null;
  similarity: number;
}

/** Row shape returned by the `taqadum_import_progress` Postgres function. */
export interface ImportProgressRow {
  dataset: Dataset;
  target_count: number;
  discovered_count: number;
  accepted_count: number;
  rejected_count: number;
  processed_count: number;
  with_transcript_count: number;
  without_transcript_count: number;
  knowledge_units_count: number;
  embeddings_count: number;
  pending_jobs_count: number;
  failed_jobs_count: number;
  avg_relevance_score: number | null;
  avg_confidence_score: number | null;
}
