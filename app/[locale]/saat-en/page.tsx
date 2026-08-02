import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { notFound } from "next/navigation";
import { getTrackByCode } from "@/lib/constants";
import { StudyAgentGrid } from "@/components/tracks/study-agent-grid";

export default async function SaatEnglishPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const track = getTrackByCode("saat_en")!;
  const trackDict = await getDictionary(track.locale);

  return (
    <div className="signal-shell py-16 sm:py-24" dir={track.direction} lang={track.locale}>
      <header className="mb-12 border-b border-border pb-10">
        <span className="signal-eyebrow">{"//"} {track.code}</span>
        <h1 className="mt-5 max-w-[15ch] text-[clamp(2.75rem,7vw,5rem)] font-bold uppercase leading-[0.92] tracking-[-0.04em]">
          {track.name}
        </h1>
        <p className="mt-5 max-w-[50ch] text-muted">{t(trackDict, "track.chooseSubject")}</p>
      </header>
      <StudyAgentGrid trackCode="saat_en" locale={locale} />
    </div>
  );
}
