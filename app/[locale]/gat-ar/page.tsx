import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { notFound } from "next/navigation";
import { getTrackByCode } from "@/lib/constants";
import { SubjectGrid } from "@/components/tracks/subject-grid";

export default async function GatArabicPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const track = getTrackByCode("gat_ar")!;
  const trackDict = await getDictionary(track.locale);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16" dir={track.direction} lang={track.locale}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">{track.nameAr}</h1>
      <p className="text-muted mb-8">{t(trackDict, "track.chooseSection")}</p>
      <SubjectGrid trackCode="gat_ar" locale={locale} />
    </div>
  );
}
