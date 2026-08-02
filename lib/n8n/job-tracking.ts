import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { computeNextRetryAt, isRetryable } from "./retry";
import { DEFAULT_MAX_ATTEMPTS, type Dataset } from "./constants";

// Every processing endpoint (classify, transcript/check, transcript/process,
// knowledge/extract, knowledge/embed) tracks its own processing_jobs row via
// this module: claim-or-create at the start, complete/fail at the end. This
// keeps job bookkeeping out of n8n entirely — n8n only ever passes
// {videoSourceId, dataset} (matching the brief's documented inputs) and the
// hourly retry workflow (taqadum-06) re-drives whatever this module leaves
// in status='failed' with next_retry_at in the past.

export interface JobContext {
  id: string;
  attemptCount: number;
  maxAttempts: number;
}

export async function claimOrCreateJob(params: {
  sourceVideoId: string;
  dataset: Dataset;
  workflowName: string;
  payload?: Record<string, unknown>;
}): Promise<JobContext> {
  const supabase = getSupabaseAdmin();

  const { data: existing, error: findError } = await supabase
    .from("processing_jobs")
    .select("id, attempt_count, max_attempts")
    .eq("source_video_id", params.sourceVideoId)
    .eq("workflow_name", params.workflowName)
    .in("status", ["queued", "retrying"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (findError) throw new Error(`Failed to look up processing job: ${findError.message}`);

  if (existing) {
    await supabase
      .from("processing_jobs")
      .update({ status: "running", started_at: new Date().toISOString() })
      .eq("id", existing.id);
    return { id: existing.id, attemptCount: existing.attempt_count, maxAttempts: existing.max_attempts };
  }

  const { data: created, error: createError } = await supabase
    .from("processing_jobs")
    .insert({
      source_video_id: params.sourceVideoId,
      dataset: params.dataset,
      workflow_name: params.workflowName,
      status: "running",
      max_attempts: DEFAULT_MAX_ATTEMPTS,
      payload: params.payload ?? {},
      started_at: new Date().toISOString(),
    })
    .select("id, attempt_count, max_attempts")
    .single();

  if (createError || !created) {
    throw new Error(`Failed to create processing job: ${createError?.message}`);
  }
  return { id: created.id, attemptCount: created.attempt_count, maxAttempts: created.max_attempts };
}

export async function queueJob(params: {
  sourceVideoId: string;
  dataset: Dataset;
  workflowName: string;
  payload: Record<string, unknown>;
}): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("processing_jobs")
    .insert({
      source_video_id: params.sourceVideoId,
      dataset: params.dataset,
      workflow_name: params.workflowName,
      status: "queued",
      max_attempts: DEFAULT_MAX_ATTEMPTS,
      payload: params.payload,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(`Failed to queue job: ${error?.message}`);
  return data.id;
}

export async function completeJob(jobId: string, result?: Record<string, unknown>): Promise<void> {
  const supabase = getSupabaseAdmin();
  await supabase
    .from("processing_jobs")
    .update({ status: "completed", completed_at: new Date().toISOString(), result: result ?? null })
    .eq("id", jobId);
}

export async function failJob(job: JobContext, errorMessage: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const nextAttemptCount = job.attemptCount + 1;
  const retryable = isRetryable(nextAttemptCount, job.maxAttempts);

  await supabase
    .from("processing_jobs")
    .update({
      status: "failed",
      attempt_count: nextAttemptCount,
      error_message: retryable
        ? errorMessage
        : `Permanently failed after ${nextAttemptCount} attempt(s): ${errorMessage}`,
      next_retry_at: retryable ? computeNextRetryAt(nextAttemptCount).toISOString() : null,
      completed_at: retryable ? null : new Date().toISOString(),
    })
    .eq("id", job.id);
}
