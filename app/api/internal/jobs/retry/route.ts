import { NextRequest } from "next/server";
import { z } from "zod";
import { isN8nRequestAuthorized } from "@/lib/n8n/auth";
import { jsonBadRequest, jsonOk, jsonRateLimited, jsonServerError, jsonUnauthorized } from "@/lib/n8n/response";
import { checkRateLimit } from "@/lib/n8n/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { logWorkflowEvent } from "@/lib/n8n/log-event";
import { RATE_LIMITS, WORKFLOW_NAMES } from "@/lib/n8n/constants";

// Workflow 6 (hourly). This endpoint only *claims* retryable jobs and hands
// their {workflowName, payload} back to n8n — n8n itself routes each job to
// the right target workflow's webhook (a Switch node keyed on workflowName),
// which re-runs the normal classify/transcript/extract/embed endpoint. Actual
// completion/failure bookkeeping happens inside those endpoints via
// lib/n8n/job-tracking.ts, not here.

const schema = z.object({
  limit: z.number().int().positive().max(100).optional(),
});

export async function POST(request: NextRequest) {
  if (!isN8nRequestAuthorized(request)) return jsonUnauthorized();

  if (!checkRateLimit("jobs:retry", RATE_LIMITS.jobsRetry.limit, RATE_LIMITS.jobsRetry.windowMs)) {
    return jsonRateLimited();
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    return jsonBadRequest("Request body must be valid JSON");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonBadRequest("Invalid request body", parsed.error.issues);

  const limit = parsed.data.limit ?? 25;
  const supabase = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  try {
    const { data: retryable, error: findError } = await supabase
      .from("processing_jobs")
      .select("id, workflow_name, dataset, source_video_id, payload, attempt_count, max_attempts")
      .eq("status", "failed")
      .lte("next_retry_at", nowIso)
      .not("next_retry_at", "is", null)
      .order("next_retry_at", { ascending: true })
      .limit(limit);

    if (findError) throw new Error(findError.message);

    const claimable = (retryable ?? []).filter((job) => job.attempt_count < job.max_attempts);
    // Jobs that already exceeded max_attempts but still matched the query
    // (shouldn't normally happen — lib/n8n/job-tracking.ts clears
    // next_retry_at once a job becomes non-retryable) are swept here too, so
    // a stale row can never resurface in a future run.
    const exhausted = (retryable ?? []).filter((job) => job.attempt_count >= job.max_attempts);

    if (exhausted.length > 0) {
      await supabase
        .from("processing_jobs")
        .update({ next_retry_at: null })
        .in(
          "id",
          exhausted.map((job) => job.id),
        );
    }

    if (claimable.length > 0) {
      const ids = claimable.map((job) => job.id);
      await supabase.from("processing_jobs").update({ status: "retrying" }).in("id", ids);

      await Promise.all(
        claimable.map((job) =>
          logWorkflowEvent({
            workflowName: WORKFLOW_NAMES.retry,
            eventType: "job_retry_claimed",
            entityId: job.id,
            payload: { targetWorkflow: job.workflow_name, dataset: job.dataset, attemptCount: job.attempt_count },
            success: true,
          }),
        ),
      );
    }

    return jsonOk({
      claimedCount: claimable.length,
      claimed: claimable.map((job) => ({
        jobId: job.id,
        workflowName: job.workflow_name,
        dataset: job.dataset,
        sourceVideoId: job.source_video_id,
        attemptCount: job.attempt_count,
        maxAttempts: job.max_attempts,
        payload: job.payload,
      })),
    });
  } catch (error) {
    await logWorkflowEvent({
      workflowName: WORKFLOW_NAMES.retry,
      eventType: "job_retry_sweep",
      success: false,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    return jsonServerError("jobs/retry", error);
  }
}
