import Link from "next/link";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { notFound } from "next/navigation";
import { TrackCard } from "@/components/ui/track-card";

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

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
          href={`/${locale}/saat-ar`}
          title={t(dict, "home.saatArTitle")}
          description={t(dict, "home.saatArDesc")}
          cta={t(dict, "home.enterTrack")}
          accent="purple"
        />
        <TrackCard
          href={`/${locale}/saat-en`}
          title={t(dict, "home.saatEnTitle")}
          description={t(dict, "home.saatEnDesc")}
          cta={t(dict, "home.enterTrack")}
          accent="teal"
        />
      </section>
    </div>
  );
}
