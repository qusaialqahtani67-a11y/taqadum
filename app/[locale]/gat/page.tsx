import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { notFound } from "next/navigation";
import { TrackCard } from "@/components/ui/track-card";

// Canonical GAT page: one English-medium track (both legacy /gat-ar and
// /gat-en redirect here), showing only its two sections — English (verbal)
// and Math (quantitative). GAT has no study agents, so both cards stay
// disabled "coming soon" placeholders, matching the SAAT pages before their
// agents shipped.
export default async function GatPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const dict = await getDictionary(locale);
  const direction = locale === "ar" ? "rtl" : "ltr";

  const sections = [
    { code: "verbal", title: t(dict, "gat.englishSection") },
    { code: "quantitative", title: t(dict, "gat.mathSection") },
  ] as const;

  return (
    <div className="signal-shell py-16 sm:py-24" dir={direction} lang={locale}>
      <header className="mb-12 border-b border-border pb-10">
        <span className="signal-eyebrow">{"//"} GAT</span>
        <h1 className="mt-5 max-w-[15ch] text-[clamp(2.75rem,7vw,5rem)] font-bold uppercase leading-[0.92] tracking-[-0.04em]">
          {t(dict, "gat.title")}
        </h1>
        <p className="mt-5 max-w-[50ch] text-muted">{t(dict, "track.chooseSection")}</p>
      </header>
      <div className="signal-grid grid sm:grid-cols-2">
        {sections.map((section, i) => (
          <TrackCard
            key={section.code}
            href={`/${locale}/gat/${section.code}`}
            title={section.title}
            description={t(dict, "track.subjectComingSoon")}
            cta={t(dict, "common.comingSoon")}
            accent={i % 2 === 0 ? "purple" : "teal"}
            disabled
          />
        ))}
      </div>
    </div>
  );
}
