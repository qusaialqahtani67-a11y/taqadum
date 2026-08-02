import { NextRequest } from "next/server";
import { z } from "zod";
import { isN8nRequestAuthorized } from "@/lib/n8n/auth";
import { jsonBadRequest, jsonOk, jsonServerError, jsonUnauthorized } from "@/lib/n8n/response";
import { logWorkflowEvent } from "@/lib/n8n/log-event";

// Generic event-logging sink any n8n workflow node can call directly
// (e.g. a "Log Success" / "Log Error" node) for events not already implied
// by a call to one of the other /api/internal/* endpoints.

const schema = z.object({
  workflowName: z.string().min(1).max(200),
  eventType: z.string().min(1).max(200),
  entityId: z.string().uuid().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  success: z.boolean().default(true),
  errorMessage: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  if (!isN8nRequestAuthorized(request)) return jsonUnauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonBadRequest("Request body must be valid JSON");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonBadRequest("Invalid request body", parsed.error.issues);

  try {
    await logWorkflowEvent({
      workflowName: parsed.data.workflowName,
      eventType: parsed.data.eventType,
      entityId: parsed.data.entityId,
      payload: parsed.data.payload,
      success: parsed.data.success,
      errorMessage: parsed.data.errorMessage,
    });
    return jsonOk({ logged: true });
  } catch (error) {
    return jsonServerError("workflows/log", error);
  }
}
