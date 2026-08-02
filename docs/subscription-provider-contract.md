# Subscription provider contract

TAQADUM's subscription-entitlement core (`lib/subscription/domain.ts`,
`lib/subscription/persistence.ts`, and the `Purchase` / `PaymentEvent` /
`SubscriptionEntitlement` Prisma models) is **provider-neutral**. No payment
provider is chosen, integrated, or referenced by name anywhere in this
codebase. This document describes what a future integration must do — it is
not itself an integration.

## Why there's no webhook route yet

A webhook endpoint that accepts unverified payloads is a way to grant free
access to anyone who can guess the URL and POST a plausible-looking body.
Until a specific provider (and its signature-verification scheme, secret,
and SDK) is chosen, there is nothing safe to verify against — so no
`app/api/.../webhook` route exists. Adding one without verification would be
a security regression, not a feature.

## What already exists

- `lib/subscription/domain.ts` — pure functions for entitlement status,
  exact 30-day renewal windows (with stacking on top of an active expiry),
  and revocation. No I/O; safe to unit test directly.
- `lib/subscription/persistence.ts` — server-only, idempotent functions
  (`applyCompletedPurchase`, `applyRefund`, `revokeSubscription`,
  `getEntitlementSnapshot`, `isUserSubscriptionActive`) built on top of the
  domain layer and two unique constraints:
  - `PaymentEvent.(provider, providerEventId)` — absorbs duplicate webhook
    deliveries of the same event.
  - `Purchase.(provider, providerPaymentId)` — absorbs the same payment
    being reported more than once under different event ids; the
    entitlement window is only extended once per payment.
- `lib/subscription/provider-adapter.ts` — the `PaymentProviderAdapter`
  interface and verified-event types a real integration must produce.
- `lib/auth/guards.ts` → `requireActiveSubscription(locale)` — gates a page
  on an active entitlement, with admins bypassing the check.
- `app/[locale]/subscription/page.tsx` — bilingual status page. It shows the
  user's current entitlement state and explicitly states that checkout is
  unavailable, without inventing a price.

## Checklist for integrating a real provider

1. **Choose a provider** and add its SDK/secret handling. Store the webhook
   signing secret in an environment variable, never in code or in this repo.
2. **Implement `PaymentProviderAdapter`** (`lib/subscription/provider-adapter.ts`)
   for that provider. `verifyWebhookRequest` must verify the
   signature/HMAC against the server-only secret and return `null` (never
   throw past the caller uncaught) on any verification failure.
3. **Add the route**, e.g. `app/api/subscription/webhook/<provider>/route.ts`:
   - Read the **raw** request body (most providers sign the raw bytes, not a
     re-serialized JSON object).
   - Call the adapter's `verifyWebhookRequest`. If it returns `null`, respond
     `400`/`401` immediately — do not call any persistence function.
   - On a verified `purchase.completed` event, call
     `applyCompletedPurchase(...)`.
   - On a verified `purchase.refunded` event, call `applyRefund(...)`.
   - Respond `200` only after the persistence call resolves, so the provider
     doesn't retry a successfully-processed event forever.
4. **Never trust client-submitted state.** Checkout initiation may originate
   from the app, but the entitlement grant must only ever come from a
   verified server-to-server webhook call, not from a client redirect/query
   param.
5. **Pricing**: this contract intentionally does not define a price. Do not
   hardcode one in the webhook route, the checkout initiation code, or the
   status page — read it from the provider's product/price configuration at
   integration time.
6. **Session independence**: subscription access is fully independent of
   login-session duration (`lib/auth/session.ts`). Do not couple the two —
   a user can be logged in with an expired subscription, or (in principle)
   have an active subscription survive a session expiry/re-login.
