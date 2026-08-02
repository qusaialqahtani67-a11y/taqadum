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

  const tracks = [
    {
      href: `/${locale}/gat-ar`,
      title: t(dict, "home.gatArTitle"),
      description: t(dict, "home.gatArDesc"),
      accent: "purple" as const,
    },
    {
      href: `/${locale}/gat-en`,
      title: t(dict, "home.gatEnTitle"),
      description: t(dict, "home.gatEnDesc"),
      accent: "teal" as const,
    },
    {
      href: `/${locale}/saat-ar`,
      title: t(dict, "home.saatArTitle"),
      description: t(dict, "home.saatArDesc"),
      accent: "purple" as const,
    },
    {
      href: `/${locale}/saat-en`,
      title: t(dict, "home.saatEnTitle"),
      description: t(dict, "home.saatEnDesc"),
      accent: "teal" as const,
    },
  ];

  return (
    <div>
      <section className="signal-hero">
        <div className="signal-shell flex min-h-[inherit] flex-col justify-center py-16 sm:py-20">
          <div className="mb-12 flex flex-wrap items-center justify-between gap-3">
            <span className="signal-eyebrow flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
              {t(dict, "common.appName")}
            </span>
            <span className="signal-eyebrow">GAT · SAAT</span>
          </div>

          <h1 className="signal-display">{t(dict, "home.heroTitle")}</h1>
          <p className="mt-8 max-w-[52ch] text-base leading-7 text-muted sm:text-lg">
            {t(dict, "home.heroSubtitle")}
          </p>
          <div className="mt-9 flex max-w-xl flex-col gap-3 sm:flex-row">
            <Link href={`/${locale}/register`} className="signal-button-primary">
              {t(dict, "home.ctaStart")} →
            </Link>
            <Link href={`/${locale}/login`} className="signal-button-secondary">
              {t(dict, "home.ctaLogin")}
            </Link>
          </div>
        </div>
      </section>

      <div className="overflow-hidden bg-foreground py-4 text-background">
        <div className="signal-marquee-track">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex min-w-max items-center"
              aria-hidden={copy === 1 ? true : undefined}
            >
              {tracks.map((track) => (
                <span
                  key={`${copy}-${track.href}`}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  className="flex min-w-[17rem] items-center justify-between gap-8 px-5 text-[11px] font-bold uppercase tracking-[0.12em] sm:min-w-[22rem] sm:px-10"
                >
                  {track.title}
                  <span className="h-1.5 w-1.5 bg-purple" aria-hidden />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="signal-shell py-16 sm:py-24">
        <div className="mb-12 grid gap-8 md:grid-cols-[1.4fr_0.6fr] md:items-end">
          <h2 className="max-w-[13ch] text-[clamp(2.75rem,6vw,4.75rem)] font-bold uppercase leading-[0.92] tracking-[-0.04em]">
            {t(dict, "home.heroTitle")}
          </h2>
          <p className="max-w-[45ch] text-sm leading-6 text-muted md:justify-self-end">
            {t(dict, "home.heroSubtitle")}
          </p>
        </div>

        <div className="signal-grid grid md:grid-cols-2">
          {tracks.map((track) => (
            <TrackCard
              key={track.href}
              href={track.href}
              title={track.title}
              description={track.description}
              cta={t(dict, "home.enterTrack")}
              accent={track.accent}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
