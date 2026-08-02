// Pure, provider-neutral subscription-entitlement rules. No I/O, no Prisma,
// no "server-only" import — this file is safe to unit test directly and is
// the single source of truth for how access windows are computed.
// Persistence (lib/subscription/persistence.ts) is a thin, idempotent shell
// around these functions.

export const SUBSCRIPTION_DURATION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const SUBSCRIPTION_DURATION_MS = SUBSCRIPTION_DURATION_DAYS * MS_PER_DAY;

export const ENTITLEMENT_STATUSES = ["active", "expired", "revoked"] as const;
export type EntitlementStatus = (typeof ENTITLEMENT_STATUSES)[number];

export const PURCHASE_STATUSES = ["pending", "completed", "refunded", "failed"] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

/** Completed and refunded payments are terminal against late/replayed completion events. */
export function isTerminalForCompletion(status: PurchaseStatus): boolean {
  return status === "completed" || status === "refunded";
}

/** Minimal shape domain functions need — persistence maps the Prisma row down to this. */
export type EntitlementSnapshot = {
  status: EntitlementStatus;
  startsAt: Date;
  expiresAt: Date;
} | null;

/**
 * The stored `status` can lag wall-clock reality (nothing sweeps "active"
 * rows to "expired" on a timer) — this reconciles the two. "revoked" always
 * wins since it reflects an explicit decision, not the passage of time.
 */
export function effectiveEntitlementStatus(
  entitlement: EntitlementSnapshot,
  now: Date,
): EntitlementStatus | "none" {
  if (!entitlement) return "none";
  if (entitlement.status === "revoked") return "revoked";
  if (entitlement.expiresAt.getTime() <= now.getTime()) return "expired";
  return "active";
}

export function isEntitlementActive(entitlement: EntitlementSnapshot, now: Date): boolean {
  return effectiveEntitlementStatus(entitlement, now) === "active";
}

/**
 * Computes the access window a completed purchase should grant. A currently
 * active entitlement stacks: the new window extends from the existing
 * expiry rather than from `now`. A lapsed, revoked, or missing entitlement
 * always restarts the window from `now`. Uses millisecond arithmetic (not
 * calendar/`setDate`) so the window is exactly `durationMs`, unaffected by
 * DST or month-length differences.
 */
export function computeRenewalWindow(
  current: EntitlementSnapshot,
  now: Date,
  durationMs: number = SUBSCRIPTION_DURATION_MS,
): { startsAt: Date; expiresAt: Date } {
  const stacksFromActive = isEntitlementActive(current, now);
  const baseline = stacksFromActive ? current!.expiresAt.getTime() : now.getTime();

  return {
    startsAt: new Date(now.getTime()),
    expiresAt: new Date(baseline + durationMs),
  };
}

/** Revocation always takes effect immediately, regardless of any remaining window. */
export function computeRevocation(now: Date): { status: "revoked"; revokedAt: Date; expiresAt: Date } {
  const at = new Date(now.getTime());
  return { status: "revoked", revokedAt: at, expiresAt: at };
}

export type RenewalPlan =
  | { alreadyProcessed: true }
  | { alreadyProcessed: false; window: { startsAt: Date; expiresAt: Date } };

/**
 * Decides what a completed-purchase event should do, given whether it was
 * already applied. The `alreadyProcessed` lookup itself is the caller's
 * (persistence layer's) job — backed by the (provider, providerPaymentId)
 * unique constraint — this function only encodes the resulting policy so
 * the idempotency *decision* is unit-testable without a database.
 */
export function planRenewalFromPurchase(
  current: EntitlementSnapshot,
  now: Date,
  alreadyProcessed: boolean,
  durationMs: number = SUBSCRIPTION_DURATION_MS,
): RenewalPlan {
  if (alreadyProcessed) return { alreadyProcessed: true };
  return { alreadyProcessed: false, window: computeRenewalWindow(current, now, durationMs) };
}
