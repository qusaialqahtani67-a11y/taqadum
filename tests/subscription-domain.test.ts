import assert from "node:assert/strict";
import test from "node:test";
import {
  SUBSCRIPTION_DURATION_MS,
  computeRenewalWindow,
  computeRevocation,
  effectiveEntitlementStatus,
  isEntitlementActive,
  isTerminalForCompletion,
  planRenewalFromPurchase,
  type EntitlementSnapshot,
} from "../lib/subscription/domain.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date("2026-01-15T12:00:00.000Z");

test("exact 30-day expiry: first-ever purchase grants exactly 30*24h from now", () => {
  const window = computeRenewalWindow(null, now);
  assert.equal(window.startsAt.getTime(), now.getTime());
  assert.equal(window.expiresAt.getTime() - window.startsAt.getTime(), 30 * DAY_MS);
  assert.equal(SUBSCRIPTION_DURATION_MS, 30 * DAY_MS);
});

test("exact 30-day expiry holds across a DST boundary (millisecond arithmetic, not calendar math)", () => {
  // US DST spring-forward 2026-03-08; window is still exactly 30*24h in absolute time.
  const beforeDst = new Date("2026-03-01T00:00:00.000Z");
  const window = computeRenewalWindow(null, beforeDst);
  assert.equal(window.expiresAt.getTime() - beforeDst.getTime(), 30 * DAY_MS);
});

test("active state: status active and expiresAt in the future is active", () => {
  const entitlement: EntitlementSnapshot = {
    status: "active",
    startsAt: now,
    expiresAt: new Date(now.getTime() + DAY_MS),
  };
  assert.equal(effectiveEntitlementStatus(entitlement, now), "active");
  assert.equal(isEntitlementActive(entitlement, now), true);
});

test("expired state: status active but expiresAt has passed reconciles to expired", () => {
  const entitlement: EntitlementSnapshot = {
    status: "active",
    startsAt: new Date(now.getTime() - 31 * DAY_MS),
    expiresAt: new Date(now.getTime() - DAY_MS),
  };
  assert.equal(effectiveEntitlementStatus(entitlement, now), "expired");
  assert.equal(isEntitlementActive(entitlement, now), false);
});

test("expired state: expiresAt exactly equal to now is expired, not active (boundary is exclusive)", () => {
  const entitlement: EntitlementSnapshot = { status: "active", startsAt: now, expiresAt: now };
  assert.equal(effectiveEntitlementStatus(entitlement, now), "expired");
});

test("revoked state: revoked status wins even if expiresAt is still in the future", () => {
  const entitlement: EntitlementSnapshot = {
    status: "revoked",
    startsAt: now,
    expiresAt: new Date(now.getTime() + 10 * DAY_MS),
  };
  assert.equal(effectiveEntitlementStatus(entitlement, now), "revoked");
  assert.equal(isEntitlementActive(entitlement, now), false);
});

test("no entitlement at all reconciles to 'none'", () => {
  assert.equal(effectiveEntitlementStatus(null, now), "none");
  assert.equal(isEntitlementActive(null, now), false);
});

test("completed and refunded purchases are terminal against late completion events", () => {
  assert.equal(isTerminalForCompletion("completed"), true);
  assert.equal(isTerminalForCompletion("refunded"), true);
  assert.equal(isTerminalForCompletion("pending"), false);
  assert.equal(isTerminalForCompletion("failed"), false);
});

test("renewal stacking: renewing an active subscription extends from its current expiry, not from now", () => {
  const currentExpiry = new Date(now.getTime() + 10 * DAY_MS);
  const entitlement: EntitlementSnapshot = { status: "active", startsAt: now, expiresAt: currentExpiry };
  const window = computeRenewalWindow(entitlement, now);
  assert.equal(window.expiresAt.getTime(), currentExpiry.getTime() + 30 * DAY_MS);
});

test("renewal stacking: two renewals compound correctly on top of each other", () => {
  const firstWindow = computeRenewalWindow(null, now);
  const firstEntitlement: EntitlementSnapshot = { status: "active", startsAt: now, expiresAt: firstWindow.expiresAt };
  const secondPurchaseAt = new Date(now.getTime() + 5 * DAY_MS);
  const secondWindow = computeRenewalWindow(firstEntitlement, secondPurchaseAt);
  // Original 30 days + another 30 days stacked on top, regardless of when the second purchase happened.
  assert.equal(secondWindow.expiresAt.getTime(), now.getTime() + 60 * DAY_MS);
});

test("renewal after expiry restarts the window from now instead of stacking on the lapsed expiry", () => {
  const lapsedExpiry = new Date(now.getTime() - DAY_MS);
  const entitlement: EntitlementSnapshot = { status: "active", startsAt: new Date(now.getTime() - 31 * DAY_MS), expiresAt: lapsedExpiry };
  const window = computeRenewalWindow(entitlement, now);
  assert.equal(window.expiresAt.getTime(), now.getTime() + 30 * DAY_MS);
});

test("renewal after revocation restarts the window from now even if the revoked expiresAt was in the future", () => {
  const entitlement: EntitlementSnapshot = {
    status: "revoked",
    startsAt: now,
    expiresAt: new Date(now.getTime() + 20 * DAY_MS),
  };
  const window = computeRenewalWindow(entitlement, now);
  assert.equal(window.expiresAt.getTime(), now.getTime() + 30 * DAY_MS);
});

test("revocation takes effect immediately, cutting any remaining window short", () => {
  const revocation = computeRevocation(now);
  assert.equal(revocation.status, "revoked");
  assert.equal(revocation.revokedAt.getTime(), now.getTime());
  assert.equal(revocation.expiresAt.getTime(), now.getTime());
});

test("idempotency invariant: an already-processed purchase event plans no renewal", () => {
  const entitlement: EntitlementSnapshot = { status: "active", startsAt: now, expiresAt: new Date(now.getTime() + DAY_MS) };
  const plan = planRenewalFromPurchase(entitlement, now, /* alreadyProcessed */ true);
  assert.equal(plan.alreadyProcessed, true);
  assert.ok(!("window" in plan));
});

test("idempotency invariant: a new purchase event plans a renewal window", () => {
  const plan = planRenewalFromPurchase(null, now, /* alreadyProcessed */ false);
  assert.equal(plan.alreadyProcessed, false);
  assert.ok("window" in plan && plan.window);
  if (plan.alreadyProcessed) throw new Error("unreachable");
  assert.equal(plan.window.expiresAt.getTime() - plan.window.startsAt.getTime(), 30 * DAY_MS);
});

test("idempotency invariant: replaying the same purchase twice never doubles the granted window", () => {
  // Simulates the persistence-layer decision without touching a database:
  // once `alreadyProcessed` is true (because the (provider, providerPaymentId)
  // unique constraint rejected the duplicate insert), no further stacking occurs.
  const firstPlan = planRenewalFromPurchase(null, now, false);
  if (firstPlan.alreadyProcessed) throw new Error("unreachable");
  const grantedEntitlement: EntitlementSnapshot = {
    status: "active",
    startsAt: firstPlan.window.startsAt,
    expiresAt: firstPlan.window.expiresAt,
  };

  const replay = planRenewalFromPurchase(grantedEntitlement, now, /* alreadyProcessed */ true);
  assert.equal(replay.alreadyProcessed, true);
  assert.equal(grantedEntitlement.expiresAt.getTime(), now.getTime() + 30 * DAY_MS);
});
