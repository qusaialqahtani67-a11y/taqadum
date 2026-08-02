import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { saatTrackPathForLocale } from "@/lib/tracks/redirects";

// Study-agent discovery lives only inside /[locale]/saat-en and
// /[locale]/saat-ar now, not a standalone catalog. Send visitors to the SAAT
// track matching the site locale they're already browsing in.
export default async function AgentsCatalogRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  redirect(saatTrackPathForLocale(rawLocale as Locale));
}
