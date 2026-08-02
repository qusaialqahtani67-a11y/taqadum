import { NextRequest } from "next/server";
import { isN8nRequestAuthorized } from "@/lib/n8n/auth";
import { jsonOk, jsonServerError, jsonUnauthorized } from "@/lib/n8n/response";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { logWorkflowEvent } from "@/lib/n8n/log-event";
import { WORKFLOW_NAMES } from "@/lib/n8n/constants";
import type { ImportProgressRow } from "@/lib/supabase/types";

// Workflow 7 (daily + on-demand). Computes live per-dataset totals via the
// taqadum_import_progress() SQL function (see the migration) rather than
// trusting incremental counters, then persists a snapshot to workflow_events
// so history can be reviewed later without a dedicated reports table.

export async function GET(request: NextRequest) {
  if (!isN8nRequestAuthorized(request)) return jsonUnauthorized();

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("taqadum_import_progress");

    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ImportProgressRow[];

    await logWorkflowEvent({
      workflowName: WORKFLOW_NAMES.progress,
      eventType: "progress_report_generated",
      payload: { generatedAt: new Date().toISOString(), datasets: rows },
      success: true,
    });

    return jsonOk({ generatedAt: new Date().toISOString(), datasets: rows });
  } catch (error) {
    await logWorkflowEvent({
      workflowName: WORKFLOW_NAMES.progress,
      eventType: "progress_report_generated",
      success: false,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    return jsonServerError("imports/progress", error);
  }
}
