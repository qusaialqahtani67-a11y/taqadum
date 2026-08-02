import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface WorkflowEventInput {
  workflowName: string;
  eventType: string;
  entityId?: string | null;
  payload?: Record<string, unknown>;
  success: boolean;
  errorMessage?: string | null;
}

/** Inserts a workflow_events row. Never throws — logging must not break the caller. */
export async function logWorkflowEvent(event: WorkflowEventInput): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("workflow_events").insert({
      workflow_name: event.workflowName,
      event_type: event.eventType,
      entity_id: event.entityId ?? null,
      payload: event.payload ?? {},
      success: event.success,
      error_message: event.errorMessage ?? null,
    });
    if (error) console.error("[workflow_events] insert failed:", error.message);
  } catch (error) {
    console.error("[workflow_events] failed to log event:", error);
  }
}
