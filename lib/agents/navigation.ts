// Pure helpers for the study-agent page's language handling. The agent page
// is reached from a specific SAAT track (saat-ar or saat-en) and must keep
// using that track's language rather than falling back to whatever the site
// UI locale happens to be — these functions make that resolution testable in
// isolation. No I/O — see tests/navigation.test.ts.

import type { Locale } from "@/lib/i18n/config";
import type { AgentLanguage } from "@/lib/agents/registry";

/**
 * The track language the student picked, carried across to the agent page via
 * the ?lang= query param. Falls back to the route's own locale only when the
 * param is missing or invalid, so a stale/garbled link still resolves.
 */
export function resolveAgentPageLanguage(rawLang: unknown, routeLocale: Locale): AgentLanguage {
  return rawLang === "ar" || rawLang === "en" ? rawLang : routeLocale;
}

/** Where "Back" on the agent page returns to — the SAAT track matching the resolved language. */
export function saatBackHref(locale: Locale, language: AgentLanguage): string {
  return `/${locale}/${language === "ar" ? "saat-ar" : "saat-en"}`;
}
