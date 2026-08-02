import { getTrackByCode } from "@/lib/constants";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { sectionName } from "@/lib/i18n/labels";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";
import { listAgentDefinitions } from "@/lib/agents/registry";
import { TrackCard } from "@/components/ui/track-card";

/**
 * The four SAAT study-agent cards (Mathematics, Physics, Chemistry, Biology —
 * lib/agents/registry.ts is the only source of that list). Titles and
 * direction always reflect the track's own fixed language (track.locale)
 * rather than the site UI locale, matching every other track page. Each card
 * links to the shared agent page for that subject, passing the track's
 * language through ?lang= so the agent page keeps using it regardless of
 * which /[locale] segment the visitor is browsing under.
 */
export async function StudyAgentGrid({
  trackCode,
  locale,
}: {
  trackCode: "saat_ar" | "saat_en";
  locale: Locale;
}) {
  const track = getTrackByCode(trackCode)!;
  const dict = await getDictionary(track.locale);
  const agents = listAgentDefinitions();

  return (
    <div className="signal-grid grid sm:grid-cols-2" dir={track.direction} lang={track.locale}>
      {agents.map((agent, i) => (
        <TrackCard
          key={agent.id}
          href={`/${locale}/agents/${agent.id}?lang=${track.locale}`}
          title={sectionName(agent.subject, track.locale)}
          description={t(dict, "agents.agentBody")}
          cta={t(dict, "agents.openAgent")}
          accent={i % 2 === 0 ? "purple" : "teal"}
        />
      ))}
    </div>
  );
}
