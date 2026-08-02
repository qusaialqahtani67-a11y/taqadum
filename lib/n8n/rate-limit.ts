// Minimal in-memory sliding-window rate limiter for expensive/dangerous
// internal endpoints (YouTube search, AI extraction, embeddings).
//
// Caveat: this state lives in the Node.js process handling the request, so it
// resets on redeploy and is NOT shared across serverless instances. That's an
// acceptable tradeoff here because these endpoints are only ever called by a
// small, trusted set of n8n workflows (not public traffic) — it still stops a
// misconfigured workflow (e.g. a retry loop) from hammering YouTube/AI APIs.
// If this app scales to multiple instances behind a load balancer, replace
// this with a shared store (e.g. a Supabase table or Redis).

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) return false;

  bucket.count += 1;
  return true;
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
