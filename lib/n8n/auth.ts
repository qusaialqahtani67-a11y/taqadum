import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const N8N_SECRET_HEADER = "x-n8n-secret";

/**
 * Verifies the `x-n8n-secret` header against N8N_WEBHOOK_SECRET using a
 * constant-time comparison so response timing can't leak how many
 * characters of the secret matched.
 */
export function isN8nRequestAuthorized(request: NextRequest): boolean {
  const expected = process.env.N8N_WEBHOOK_SECRET;
  if (!expected) return false;

  const provided = request.headers.get(N8N_SECRET_HEADER);
  if (!provided) return false;

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}
