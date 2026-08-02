import { DEFAULT_MAX_ATTEMPTS, RETRY_BACKOFF_BASE_MINUTES } from "./constants";

/**
 * Exponential backoff: attempt 1 -> base, attempt 2 -> base*2, attempt 3 -> base*4, ...
 * `attemptCount` is the number of attempts already made (0 before the first try).
 */
export function computeNextRetryAt(attemptCount: number, now: Date = new Date()): Date {
  const minutes = RETRY_BACKOFF_BASE_MINUTES * Math.pow(2, Math.max(0, attemptCount - 1));
  return new Date(now.getTime() + minutes * 60_000);
}

export function isRetryable(attemptCount: number, maxAttempts: number = DEFAULT_MAX_ATTEMPTS): boolean {
  return attemptCount < maxAttempts;
}
