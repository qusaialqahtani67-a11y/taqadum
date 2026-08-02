-- TAQADUM n8n knowledge-base schema.
-- Four fully separate GAT/Qudurat datasets: english_verbal, english_math, arabic_verbal, arabic_math.
-- This schema is independent of the existing Prisma/SQLite schema (users, questions, practice sessions),
-- which continues to own the exam-delivery domain. This migration owns the video-ingestion /
-- knowledge-extraction / retrieval pipeline that the n8n workflows and /api/internal/* endpoints operate on.
--
-- Apply with the Supabase CLI:
--   supabase db push
-- or paste directly into the Supabase SQL editor.

create extension if not exists pgcrypto;
create extension if not exists vector;

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current on every row update.
-- ---------------------------------------------------------------------------
create or replace function taqadum_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------------
-- 1. video_sources
-- ---------------------------------------------------------------------------
create table if not exists video_sources (
  id                          uuid primary key default gen_random_uuid(),
  external_video_id           text not null,
  source_type                 text not null default 'youtube'
                                 check (source_type in ('youtube')),
  source_url                  text not null,
  embed_url                   text not null,
  title                       text not null,
  description                 text,
  channel_name                text,
  channel_id                  text,
  thumbnail_url               text,
  duration_seconds            integer,
  published_at                timestamptz,
  detected_language           text check (detected_language in ('en', 'ar', 'unknown')),
  dataset                     text not null
                                 check (dataset in ('english_verbal', 'english_math', 'arabic_verbal', 'arabic_math')),
  subject                     text check (subject in ('verbal', 'math')),
  primary_topic               text,
  secondary_topics            text[] not null default '{}',
  matched_query                text,
  relevance_score             numeric(6, 2),
  educational_quality_score   numeric(6, 2),
  transcript_status           text not null default 'pending'
                                 check (transcript_status in
                                   ('pending', 'available', 'unavailable', 'failed', 'restricted', 'processed')),
  processing_status           text not null default 'discovered'
                                 check (processing_status in
                                   ('discovered', 'classifying', 'classified', 'rejected',
                                    'transcribing', 'extracting', 'embedding', 'completed', 'failed')),
  review_status                text not null default 'pending'
                                 check (review_status in ('pending', 'approved', 'rejected', 'needs_review')),
  is_embeddable                boolean not null default false,
  is_public                    boolean not null default false,
  error_message                text,
  -- Additive beyond the spec's field list: Workflow 3 requires storing processed
  -- transcript text server-side and passing only IDs through n8n ("do not pass
  -- very large transcript payloads through many n8n nodes"). These three columns
  -- are that server-side store.
  transcript_segments          jsonb not null default '[]'::jsonb,
  transcript_language          text,
  transcript_source            text,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now(),
  constraint video_sources_external_video_id_key unique (external_video_id)
);

drop trigger if exists set_updated_at on video_sources;
create trigger set_updated_at before update on video_sources
  for each row execute function taqadum_set_updated_at();

create index if not exists idx_video_sources_dataset on video_sources (dataset);
create index if not exists idx_video_sources_subject on video_sources (subject);
create index if not exists idx_video_sources_primary_topic on video_sources (primary_topic);
create index if not exists idx_video_sources_processing_status on video_sources (processing_status);
create index if not exists idx_video_sources_review_status on video_sources (review_status);
create index if not exists idx_video_sources_relevance_score on video_sources (relevance_score desc);
create index if not exists idx_video_sources_created_at on video_sources (created_at desc);
create index if not exists idx_video_sources_dataset_status on video_sources (dataset, processing_status);

alter table video_sources enable row level security;

-- ---------------------------------------------------------------------------
-- 2. knowledge_units
-- ---------------------------------------------------------------------------
create table if not exists knowledge_units (
  id                       uuid primary key default gen_random_uuid(),
  source_video_id          uuid not null references video_sources (id) on delete cascade,
  dataset                  text not null
                             check (dataset in ('english_verbal', 'english_math', 'arabic_verbal', 'arabic_math')),
  language                 text not null check (language in ('en', 'ar')),
  subject                  text not null check (subject in ('verbal', 'math')),
  topic                    text not null,
  subtopic                 text,
  knowledge_type           text not null,
  title                    text not null,
  explanation              text not null,
  structured_steps         jsonb not null default '[]'::jsonb,
  formula                  text,
  variables                jsonb not null default '{}'::jsonb,
  normal_method            jsonb not null default '{}'::jsonb,
  fastest_method           jsonb not null default '{}'::jsonb,
  alternative_method       jsonb not null default '{}'::jsonb,
  when_to_use              text,
  limitations              text,
  common_mistakes          jsonb not null default '[]'::jsonb,
  exam_traps               jsonb not null default '[]'::jsonb,
  example_summary          text,
  difficulty               text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  confidence_score         numeric(6, 2) not null default 0,
  source_timestamp_start   numeric(10, 2),
  source_timestamp_end     numeric(10, 2),
  review_status            text not null default 'pending'
                             check (review_status in ('pending', 'approved', 'rejected', 'needs_review')),
  -- Additive beyond the spec's field list: required by Workflow 5 ("mark the units indexed")
  -- so embedding storage is idempotent and retrieval only reads embedded units.
  is_indexed               boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

drop trigger if exists set_updated_at on knowledge_units;
create trigger set_updated_at before update on knowledge_units
  for each row execute function taqadum_set_updated_at();

create index if not exists idx_knowledge_units_dataset on knowledge_units (dataset);
create index if not exists idx_knowledge_units_subject on knowledge_units (subject);
create index if not exists idx_knowledge_units_topic on knowledge_units (topic);
create index if not exists idx_knowledge_units_source_video_id on knowledge_units (source_video_id);
create index if not exists idx_knowledge_units_review_status on knowledge_units (review_status);
create index if not exists idx_knowledge_units_created_at on knowledge_units (created_at desc);
create index if not exists idx_knowledge_units_dataset_indexed on knowledge_units (dataset, is_indexed);

alter table knowledge_units enable row level security;

-- ---------------------------------------------------------------------------
-- 3. processing_jobs
-- ---------------------------------------------------------------------------
create table if not exists processing_jobs (
  id                 uuid primary key default gen_random_uuid(),
  source_video_id    uuid references video_sources (id) on delete cascade,
  workflow_name      text not null,
  dataset            text not null
                        check (dataset in ('english_verbal', 'english_math', 'arabic_verbal', 'arabic_math')),
  status             text not null default 'queued'
                        check (status in ('queued', 'running', 'completed', 'failed', 'retrying', 'skipped')),
  attempt_count      integer not null default 0,
  max_attempts       integer not null default 3,
  payload            jsonb not null default '{}'::jsonb,
  result             jsonb,
  error_message      text,
  next_retry_at      timestamptz,
  started_at         timestamptz,
  completed_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

drop trigger if exists set_updated_at on processing_jobs;
create trigger set_updated_at before update on processing_jobs
  for each row execute function taqadum_set_updated_at();

create index if not exists idx_processing_jobs_dataset on processing_jobs (dataset);
create index if not exists idx_processing_jobs_status on processing_jobs (status);
create index if not exists idx_processing_jobs_source_video_id on processing_jobs (source_video_id);
create index if not exists idx_processing_jobs_next_retry_at on processing_jobs (next_retry_at);
create index if not exists idx_processing_jobs_created_at on processing_jobs (created_at desc);
create index if not exists idx_processing_jobs_status_retry on processing_jobs (status, next_retry_at);

alter table processing_jobs enable row level security;

-- ---------------------------------------------------------------------------
-- 4. import_runs
-- ---------------------------------------------------------------------------
create table if not exists import_runs (
  id                        uuid primary key default gen_random_uuid(),
  dataset                   text not null
                              check (dataset in ('english_verbal', 'english_math', 'arabic_verbal', 'arabic_math')),
  target_count              integer not null,
  discovered_count          integer not null default 0,
  accepted_count            integer not null default 0,
  rejected_count            integer not null default 0,
  duplicate_count           integer not null default 0,
  processed_count           integer not null default 0,
  knowledge_units_count     integer not null default 0,
  embedding_count           integer not null default 0,
  status                    text not null default 'running'
                              check (status in ('running', 'completed', 'failed', 'cancelled')),
  last_cursor               text,
  api_requests              integer not null default 0,
  error_message             text,
  started_at                timestamptz not null default now(),
  completed_at              timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

drop trigger if exists set_updated_at on import_runs;
create trigger set_updated_at before update on import_runs
  for each row execute function taqadum_set_updated_at();

create index if not exists idx_import_runs_dataset on import_runs (dataset);
create index if not exists idx_import_runs_status on import_runs (status);
create index if not exists idx_import_runs_created_at on import_runs (created_at desc);

alter table import_runs enable row level security;

-- ---------------------------------------------------------------------------
-- 5. workflow_events
-- ---------------------------------------------------------------------------
create table if not exists workflow_events (
  id              uuid primary key default gen_random_uuid(),
  workflow_name   text not null,
  event_type      text not null,
  entity_id       uuid,
  payload         jsonb not null default '{}'::jsonb,
  success         boolean not null default true,
  error_message   text,
  created_at      timestamptz not null default now()
);

create index if not exists idx_workflow_events_workflow_name on workflow_events (workflow_name);
create index if not exists idx_workflow_events_created_at on workflow_events (created_at desc);
create index if not exists idx_workflow_events_success on workflow_events (success);

alter table workflow_events enable row level security;

-- ---------------------------------------------------------------------------
-- 6. knowledge_embeddings (additive: pgvector storage required by Workflow 5,
--    not in the spec's literal table list but necessary to fulfil it).
--    Dimension 1536 matches OpenAI text-embedding-3-small. If EMBEDDING_MODEL
--    is changed to a model with a different output dimension, this column's
--    dimension must be migrated to match.
-- ---------------------------------------------------------------------------
create table if not exists knowledge_embeddings (
  id                        uuid primary key default gen_random_uuid(),
  knowledge_unit_id         uuid not null references knowledge_units (id) on delete cascade,
  source_video_id           uuid not null references video_sources (id) on delete cascade,
  dataset                   text not null
                              check (dataset in ('english_verbal', 'english_math', 'arabic_verbal', 'arabic_math')),
  language                  text not null check (language in ('en', 'ar')),
  subject                   text not null check (subject in ('verbal', 'math')),
  topic                     text,
  subtopic                  text,
  knowledge_type            text,
  difficulty                text,
  confidence_score          numeric(6, 2),
  source_url                text,
  source_timestamp_start    numeric(10, 2),
  source_timestamp_end      numeric(10, 2),
  embedding_model           text not null,
  embedding                 vector(1536) not null,
  created_at                timestamptz not null default now(),
  constraint knowledge_embeddings_unit_key unique (knowledge_unit_id)
);

create index if not exists idx_knowledge_embeddings_dataset on knowledge_embeddings (dataset);
create index if not exists idx_knowledge_embeddings_vector on knowledge_embeddings
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

alter table knowledge_embeddings enable row level security;

-- No RLS policies are defined for anon/authenticated roles: every one of these
-- tables is written and read exclusively by server-side code using the
-- Supabase service role key (which bypasses RLS). This enforces
-- "server-side credentials only" at the database layer as defense in depth.

-- ---------------------------------------------------------------------------
-- Function: taqadum_import_progress
-- Backs GET /api/internal/imports/progress (Workflow 7). Computes live,
-- authoritative per-dataset totals in one round trip instead of trusting
-- cumulative counters (which can drift under retries/partial failures).
-- ---------------------------------------------------------------------------
create or replace function taqadum_import_progress()
returns table (
  dataset                     text,
  target_count                integer,
  discovered_count            bigint,
  accepted_count               bigint,
  rejected_count               bigint,
  processed_count              bigint,
  with_transcript_count        bigint,
  without_transcript_count     bigint,
  knowledge_units_count        bigint,
  embeddings_count             bigint,
  pending_jobs_count           bigint,
  failed_jobs_count            bigint,
  avg_relevance_score          numeric,
  avg_confidence_score         numeric
)
language sql
stable
as $$
  select
    d.dataset,
    1000 as target_count,
    coalesce((select sum(ir.discovered_count) from import_runs ir where ir.dataset = d.dataset), 0) as discovered_count,
    (select count(*) from video_sources vs where vs.dataset = d.dataset) as accepted_count,
    coalesce((select sum(ir.rejected_count) from import_runs ir where ir.dataset = d.dataset), 0) as rejected_count,
    (select count(*) from video_sources vs
       where vs.dataset = d.dataset and vs.processing_status not in ('discovered', 'classifying')) as processed_count,
    (select count(*) from video_sources vs
       where vs.dataset = d.dataset and vs.transcript_status = 'processed') as with_transcript_count,
    (select count(*) from video_sources vs
       where vs.dataset = d.dataset and vs.transcript_status in ('unavailable', 'restricted', 'failed')) as without_transcript_count,
    (select count(*) from knowledge_units ku where ku.dataset = d.dataset) as knowledge_units_count,
    (select count(*) from knowledge_embeddings ke where ke.dataset = d.dataset) as embeddings_count,
    (select count(*) from processing_jobs pj
       where pj.dataset = d.dataset and pj.status in ('queued', 'running', 'retrying')) as pending_jobs_count,
    (select count(*) from processing_jobs pj where pj.dataset = d.dataset and pj.status = 'failed') as failed_jobs_count,
    (select round(avg(vs.relevance_score), 2) from video_sources vs where vs.dataset = d.dataset) as avg_relevance_score,
    (select round(avg(ku.confidence_score), 2) from knowledge_units ku where ku.dataset = d.dataset) as avg_confidence_score
  from (values ('english_verbal'), ('english_math'), ('arabic_verbal'), ('arabic_math')) as d(dataset);
$$;

-- ---------------------------------------------------------------------------
-- Function: taqadum_match_knowledge
-- Backs POST /api/internal/tutor/retrieve (Workflow 8). The `where ke.dataset
-- = match_dataset` clause is a hard, database-level enforcement of "never
-- search all four vector libraries together" — even a bug in application code
-- can't cross datasets here.
-- ---------------------------------------------------------------------------
create or replace function taqadum_match_knowledge(
  query_embedding vector(1536),
  match_dataset text,
  match_count int default 5,
  min_confidence numeric default 50
)
returns table (
  knowledge_unit_id       uuid,
  source_video_id         uuid,
  topic                   text,
  subtopic                text,
  knowledge_type          text,
  title                   text,
  explanation             text,
  formula                 text,
  normal_method           jsonb,
  fastest_method          jsonb,
  alternative_method      jsonb,
  when_to_use             text,
  limitations             text,
  common_mistakes         jsonb,
  exam_traps              jsonb,
  difficulty              text,
  confidence_score        numeric,
  source_url              text,
  source_timestamp_start  numeric,
  source_timestamp_end    numeric,
  similarity              numeric
)
language sql
stable
as $$
  select
    ku.id as knowledge_unit_id,
    ku.source_video_id,
    ku.topic, ku.subtopic, ku.knowledge_type, ku.title, ku.explanation, ku.formula,
    ku.normal_method, ku.fastest_method, ku.alternative_method,
    ku.when_to_use, ku.limitations, ku.common_mistakes, ku.exam_traps,
    ku.difficulty, ku.confidence_score,
    vs.source_url,
    ke.source_timestamp_start, ke.source_timestamp_end,
    (1 - (ke.embedding <=> query_embedding))::numeric as similarity
  from knowledge_embeddings ke
  join knowledge_units ku on ku.id = ke.knowledge_unit_id
  join video_sources vs on vs.id = ke.source_video_id
  where ke.dataset = match_dataset
    and ku.dataset = match_dataset
    and ku.review_status = 'approved'
    and ku.confidence_score >= min_confidence
  order by ke.embedding <=> query_embedding
  limit match_count;
$$;
