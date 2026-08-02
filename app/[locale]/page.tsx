import Link from "next/link";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { notFound } from "next/navigation";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const dict = await getDictionary(locale);

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-20 pb-16 text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-gradient-brand">
          {t(dict, "home.heroTitle")}
        </h1>
        <p className="mt-6 max-w-2xl mx-auto text-lg text-muted">{t(dict, "home.heroSubtitle")}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href={`/${locale}/register`}
            className="rounded-full gradient-brand px-6 py-3 font-medium text-white"
          >
            {t(dict, "home.ctaStart")}
          </Link>
          <Link
            href={`/${locale}/login`}
            className="rounded-full border border-border px-6 py-3 font-medium text-foreground hover:border-purple-soft"
          >
            {t(dict, "home.ctaLogin")}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24 grid gap-6 sm:grid-cols-3">
        <TrackCard
          href={`/${locale}/gat-ar`}
          title={t(dict, "home.gatArTitle")}
          description={t(dict, "home.gatArDesc")}
          cta={t(dict, "home.enterTrack")}
          accent="purple"
        />
        <TrackCard
          href={`/${locale}/gat-en`}
          title={t(dict, "home.gatEnTitle")}
          description={t(dict, "home.gatEnDesc")}
          cta={t(dict, "home.enterTrack")}
          accent="teal"
        />
        <TrackCard
          href={`/${locale}/saat`}
          title={t(dict, "home.saatTitle")}
          description={t(dict, "home.saatDesc")}
          cta={t(dict, "common.comingSoon")}
          accent="muted"
          disabled
        />
      </section>
    </div>
  );
}

function TrackCard({
  href,
  title,
  description,
  cta,
  accent,
  disabled,
}: {
  href: string;
  title: string;
  description: string;
  cta: string;
  accent: "purple" | "teal" | "muted";
  disabled?: boolean;
}) {
  const accentClass =
    accent === "purple" ? "text-purple-soft" : accent === "teal" ? "text-teal-soft" : "text-muted";

  const content = (
    <div className="h-full rounded-2xl border border-border bg-surface p-6 flex flex-col gap-3 transition-colors hover:border-purple-soft/60">
      <span
        className={`inline-block h-2.5 w-2.5 rounded-sm rotate-45 ${
          accent === "purple" ? "bg-purple" : accent === "teal" ? "bg-teal" : "bg-border"
        }`}
        aria-hidden
      />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted flex-1">{description}</p>
      <span className={`text-sm font-medium ${accentClass}`}>{cta} →</span>
    </div>
  );

  if (disabled) {
    return (
      <div aria-disabled className="opacity-60 cursor-not-allowed">
        {content}
      </div>
    );
  }

  return <Link href={href}>{content}</Link>;
}
