import "server-only";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import {
  computeRenewalWindow,
  computeRevocation,
  effectiveEntitlementStatus,
  isTerminalForCompletion,
  type EntitlementSnapshot,
  type EntitlementStatus,
  type PurchaseStatus,
} from "@/lib/subscription/domain";

function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export type EntitlementRecord = {
  status: EntitlementStatus;
  startsAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
};

function toSnapshot(record: EntitlementRecord | null): EntitlementSnapshot {
  if (!record) return null;
  return { status: record.status, startsAt: record.startsAt, expiresAt: record.expiresAt };
}

/** Full entitlement row for display purposes (e.g. the subscription status page). */
export async function getEntitlementSnapshot(userId: string): Promise<EntitlementRecord | null> {
  const entitlement = await prisma.subscriptionEntitlement.findUnique({ where: { userId } });
  if (!entitlement) return null;
  return {
    status: entitlement.status as EntitlementStatus,
    startsAt: entitlement.startsAt,
    expiresAt: entitlement.expiresAt,
    revokedAt: entitlement.revokedAt,
    revokedReason: entitlement.revokedReason,
  };
}

/** Whether `userId` currently has paid access, reconciling stored status against wall-clock time. */
export async function isUserSubscriptionActive(userId: string, now: Date = new Date()): Promise<boolean> {
  const entitlement = await getEntitlementSnapshot(userId);
  return effectiveEntitlementStatus(toSnapshot(entitlement), now) === "active";
}

export type CompletedPurchaseInput = {
  userId: string;
  provider: string;
  providerPaymentId: string;
  providerEventId: string;
  providerCustomerId?: string | null;
  amountCents?: number | null;
  currency?: string | null;
  rawPayload?: unknown;
};

export type ApplyPurchaseResult =
  | { alreadyProcessed: true; purchaseId?: string }
  | { alreadyProcessed: false; purchaseId: string; expiresAt: Date };

/**
 * Idempotently applies a *verified* completed-purchase event (the caller —
 * a future provider adapter, see lib/subscription/provider-adapter.ts — is
 * responsible for signature verification before this is ever called).
 *
 * Idempotency has two layers:
 *  1. (provider, providerEventId) uniqueness on PaymentEvent absorbs
 *     duplicate webhook deliveries of the exact same event.
 *  2. (provider, providerPaymentId) uniqueness on Purchase absorbs the case
 *     where the same payment is reported via more than one distinct event —
 *     the entitlement window is only extended once per payment.
 */
export async function applyCompletedPurchase(
  input: CompletedPurchaseInput,
  now: Date = new Date(),
): Promise<ApplyPurchaseResult> {
  return prisma.$transaction(async (tx) => {
    let event;
    try {
      event = await tx.paymentEvent.create({
        data: {
          provider: input.provider,
          providerEventId: input.providerEventId,
          type: "purchase.completed",
          payload: input.rawPayload !== undefined ? JSON.stringify(input.rawPayload) : null,
        },
      });
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        return { alreadyProcessed: true };
      }
      throw error;
    }

    const existingPurchase = await tx.purchase.findUnique({
      where: { provider_providerPaymentId: { provider: input.provider, providerPaymentId: input.providerPaymentId } },
    });

    if (existingPurchase && isTerminalForCompletion(existingPurchase.status as PurchaseStatus)) {
      // A refunded purchase is terminal: a late/out-of-order completion event
      // for the same payment must never resurrect access after revocation.
      await tx.paymentEvent.update({
        where: { id: event.id },
        data: { purchaseId: existingPurchase.id, processedAt: now },
      });
      return { alreadyProcessed: true, purchaseId: existingPurchase.id };
    }

    const currentEntitlement = await tx.subscriptionEntitlement.findUnique({ where: { userId: input.userId } });
    const currentSnapshot: EntitlementSnapshot = currentEntitlement
      ? {
          status: currentEntitlement.status as EntitlementStatus,
          startsAt: currentEntitlement.startsAt,
          expiresAt: currentEntitlement.expiresAt,
        }
      : null;
    const window = computeRenewalWindow(currentSnapshot, now);

    const purchase = await tx.purchase.upsert({
      where: { provider_providerPaymentId: { provider: input.provider, providerPaymentId: input.providerPaymentId } },
      create: {
        userId: input.userId,
        provider: input.provider,
        providerPaymentId: input.providerPaymentId,
        providerCustomerId: input.providerCustomerId ?? null,
        status: "completed",
        amountCents: input.amountCents ?? null,
        currency: input.currency ?? null,
      },
      update: {
        status: "completed",
        providerCustomerId: input.providerCustomerId ?? null,
      },
    });

    await tx.subscriptionEntitlement.upsert({
      where: { userId: input.userId },
      create: {
        userId: input.userId,
        status: "active",
        startsAt: window.startsAt,
        expiresAt: window.expiresAt,
        lastPurchaseId: purchase.id,
      },
      update: {
        status: "active",
        // The original start date is preserved across renewals; only the
        // expiry moves. A first-time grant has no prior row to preserve.
        startsAt: currentEntitlement ? currentEntitlement.startsAt : window.startsAt,
        expiresAt: window.expiresAt,
        lastPurchaseId: purchase.id,
        revokedAt: null,
        revokedReason: null,
      },
    });

    await tx.paymentEvent.update({
      where: { id: event.id },
      data: { purchaseId: purchase.id, processedAt: now },
    });

    return { alreadyProcessed: false, purchaseId: purchase.id, expiresAt: window.expiresAt };
  });
}

export type RefundInput = {
  provider: string;
  providerPaymentId: string;
  providerEventId: string;
  reason?: string | null;
  rawPayload?: unknown;
};

export type ApplyRefundResult =
  | { alreadyProcessed: true }
  | { alreadyProcessed: false; purchaseFound: boolean };

/**
 * Idempotently applies a *verified* refund/chargeback event. Revokes the
 * user's entitlement only when the refunded purchase is the one that most
 * recently extended it — refunding an older, already-superseded purchase in
 * a stacked renewal history does not claw back a later, separate purchase.
 */
export async function applyRefund(input: RefundInput, now: Date = new Date()): Promise<ApplyRefundResult> {
  return prisma.$transaction(async (tx) => {
    let event;
    try {
      event = await tx.paymentEvent.create({
        data: {
          provider: input.provider,
          providerEventId: input.providerEventId,
          type: "purchase.refunded",
          payload: input.rawPayload !== undefined ? JSON.stringify(input.rawPayload) : null,
        },
      });
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        return { alreadyProcessed: true };
      }
      throw error;
    }

    const purchase = await tx.purchase.findUnique({
      where: { provider_providerPaymentId: { provider: input.provider, providerPaymentId: input.providerPaymentId } },
    });

    if (!purchase) {
      await tx.paymentEvent.update({ where: { id: event.id }, data: { processedAt: now } });
      return { alreadyProcessed: false, purchaseFound: false };
    }

    await tx.purchase.update({ where: { id: purchase.id }, data: { status: "refunded" } });

    const entitlement = await tx.subscriptionEntitlement.findUnique({ where: { userId: purchase.userId } });
    if (entitlement && entitlement.lastPurchaseId === purchase.id) {
      const revocation = computeRevocation(now);
      await tx.subscriptionEntitlement.update({
        where: { userId: purchase.userId },
        data: {
          status: revocation.status,
          revokedAt: revocation.revokedAt,
          revokedReason: input.reason ?? "refund",
          expiresAt: revocation.expiresAt,
        },
      });
    }

    await tx.paymentEvent.update({
      where: { id: event.id },
      data: { purchaseId: purchase.id, processedAt: now },
    });

    return { alreadyProcessed: false, purchaseFound: true };
  });
}

/** Manual/admin revocation, independent of any specific purchase (e.g. abuse or chargeback handling). */
export async function revokeSubscription(userId: string, reason: string, now: Date = new Date()): Promise<void> {
  const revocation = computeRevocation(now);
  await prisma.subscriptionEntitlement.update({
    where: { userId },
    data: {
      status: revocation.status,
      revokedAt: revocation.revokedAt,
      revokedReason: reason,
      expiresAt: revocation.expiresAt,
    },
  });
}
