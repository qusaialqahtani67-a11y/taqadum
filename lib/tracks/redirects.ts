// Pure path-derivation helpers for the retired standalone GAT/agents-catalog
// routes. No I/O — safe to unit test directly. See tests/navigation.test.ts.

import type { Locale } from "@/lib/i18n/config";

/**
 * GAT no longer has per-language routes or study agents. Both legacy
 * /gat-ar and /gat-en paths redirect to this single canonical, English-medium
 * GAT page.
 */
export function gatCanonicalPath(locale: Locale): string {
  return `/${locale}/gat`;
}

/**
 * /[locale]/agents no longer renders a catalog page. It forwards visitors to
 * the SAAT track that matches the site locale they're already browsing in.
 */
export function saatTrackPathForLocale(locale: Locale): string {
  return locale === "ar" ? `/${locale}/saat-ar` : `/${locale}/saat-en`;
}
