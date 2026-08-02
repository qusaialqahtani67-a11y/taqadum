import { getDictionary } from "@/lib/i18n/dictionaries";
import { TRACK_SECTIONS, getTrackByCode, type TrackCode } from "@/lib/constants";
import { sectionName } from "@/lib/i18n/labels";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";
import { TrackCard } from "@/components/ui/track-card";

/**
 * Subject cards for a track. Content (labels, direction) always reflects the track's own
 * fixed language (track.locale) rather than the site UI locale — SAAT Arabic stays Arabic
 * and SAAT English stays English no matter which /ar or /en route it's viewed from.
 */
export async function SubjectGrid({ trackCode, locale }: { trackCode: TrackCode; locale: Locale }) {
  const track = getTrackByCode(trackCode)!;
  const dict = await getDictionary(track.locale);
  const sections = TRACK_SECTIONS[trackCode];

  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      dir={track.direction}
      lang={track.locale}
    >
      {sections.map((code, i) => (
        <TrackCard
          key={code}
          href={`/${locale}/${track.slug}/${code}`}
          title={sectionName(code, track.locale)}
          description={t(dict, "track.subjectComingSoon")}
          cta={t(dict, "common.comingSoon")}
          accent={i % 2 === 0 ? "purple" : "teal"}
          disabled
        />
      ))}
    </div>
  );
}
