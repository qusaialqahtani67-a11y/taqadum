import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonOk<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function jsonUnauthorized(message = "Invalid or missing x-n8n-secret header") {
  return NextResponse.json({ ok: false, error: "unauthorized", message }, { status: 401 });
}

export function jsonBadRequest(message: string, issues?: ZodError["issues"]) {
  return NextResponse.json({ ok: false, error: "bad_request", message, issues }, { status: 400 });
}

export function jsonNotFound(message = "Resource not found") {
  return NextResponse.json({ ok: false, error: "not_found", message }, { status: 404 });
}

export function jsonRateLimited(message = "Rate limit exceeded, retry later") {
  return NextResponse.json({ ok: false, error: "rate_limited", message }, { status: 429 });
}

/**
 * Logs the real error server-side but never leaks stack traces or internal
 * details to the caller (n8n / the client app).
 */
export function jsonServerError(context: string, error: unknown) {
  console.error(`[api/internal] ${context}:`, error);
  return NextResponse.json(
    { ok: false, error: "internal_error", message: "Something went wrong. Check server logs." },
    { status: 500 },
  );
}
