import Link from "next/link";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n/t";
import { requireUser } from "@/lib/auth/guards";
import { getEntitlementSnapshot } from "@/lib/subscription/persistence";
import { effectiveEntitlementStatus } from "@/lib/subscription/domain";

// Target of requireActiveSubscription()'s redirect (lib/auth/guards.ts).
// Deliberately does not gate itself on an active subscription — that would redirect here forever.
export default async function SubscriptionStatusPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const dict = await getDictionary(locale);

  const user = await requireUser(locale);
  const entitlement = await getEntitlementSnapshot(user.id);
  const now = new Date();
  const status = effectiveEntitlementStatus(entitlement, now);

  const statusLabel =
    status === "active"
      ? t(dict, "subscription.statusActive")
      : status === "expired"
        ? t(dict, "subscription.statusExpired")
        : status === "revoked"
          ? t(dict, "subscription.statusRevoked")
          : t(dict, "subscription.statusNone");

  const dateFormatter = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
    dateStyle: "long",
  });

  return (
    <div className="signal-shell py-16 sm:py-24">
      <div className="mx-auto max-w-2xl">
        <div className="mb-7 h-0.5 w-12 bg-purple" aria-hidden />
        <h1 className="mb-8 text-[clamp(2rem,5vw,3rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em]">
          {t(dict, "subscription.title")}
        </h1>

        <div className="signal-card mb-6 p-6 sm:p-8">
          <p className="text-lg font-semibold">{statusLabel}</p>
          {entitlement && status !== "none" && (
            <p className="mt-2 text-sm text-muted">
              {t(dict, "subscription.expiresOn", { date: dateFormatter.format(entitlement.expiresAt) })}
            </p>
          )}
          {status === "revoked" && entitlement?.revokedReason && (
            <p className="mt-2 text-sm text-muted">
              {t(dict, "subscription.revokedReason", { reason: entitlement.revokedReason })}
            </p>
          )}
        </div>

        <div className="border border-border bg-surface-raised p-6 sm:p-8">
          <p className="signal-eyebrow mb-3">{t(dict, "subscription.checkoutUnavailableTitle")}</p>
          <p className="text-sm leading-6 text-muted">{t(dict, "subscription.checkoutUnavailableBody")}</p>
        </div>

        <Link href={`/${locale}`} className="signal-button-secondary mt-8 inline-flex">
          {t(dict, "subscription.backHome")}
        </Link>
      </div>
    </div>
  );
}
