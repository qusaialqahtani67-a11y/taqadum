// Contract a future payment-provider integration must satisfy. No provider
// is chosen or implemented here — see docs/subscription-provider-contract.md
// for the full rationale and the checklist for wiring one up later.
//
// The one rule that matters most: nothing that implements
// `PaymentProviderAdapter` may hand a payload to
// lib/subscription/persistence.ts unless `verifyWebhookRequest` has already
// cryptographically verified it came from the provider (signature/HMAC
// check against a server-only secret). There is no public route today that
// accepts unverified payloads, and there must never be one.

/** Provider slug, e.g. "stripe" | "tap" | "moyasar" | "paddle" — decided when a provider is integrated. */
export type SubscriptionProviderId = string;

export type VerifiedPurchaseCompletedEvent = {
  kind: "purchase.completed";
  provider: SubscriptionProviderId;
  /** Provider's unique id for this specific event/notification — the webhook-replay idempotency key. */
  providerEventId: string;
  /** Provider's unique id for the underlying payment/charge — the purchase idempotency key. */
  providerPaymentId: string;
  providerCustomerId?: string | null;
  /** Must be resolved by the adapter (e.g. via providerCustomerId → User mapping) before this event is emitted. */
  userId: string;
  /** Provider-reported amount and currency; TAQADUM never invents or displays a price it wasn't told. */
  amountCents?: number | null;
  currency?: string | null;
  rawPayload?: unknown;
  occurredAt: Date;
};

export type VerifiedPurchaseRefundedEvent = {
  kind: "purchase.refunded";
  provider: SubscriptionProviderId;
  providerEventId: string;
  providerPaymentId: string;
  reason?: string | null;
  rawPayload?: unknown;
  occurredAt: Date;
};

export type VerifiedPaymentEvent = VerifiedPurchaseCompletedEvent | VerifiedPurchaseRefundedEvent;

export interface PaymentProviderAdapter {
  readonly provider: SubscriptionProviderId;

  /**
   * Verifies an inbound webhook request (signature/HMAC against a
   * server-only secret) and maps it to a `VerifiedPaymentEvent`. Must
   * reject (throw, or return null) on any signature failure — the caller
   * (the future webhook route) must treat a null/rejected result as "do not
   * call persistence, respond 400" and must never fall back to trusting the
   * raw body.
   */
  verifyWebhookRequest(request: Request): Promise<VerifiedPaymentEvent | null>;
}
