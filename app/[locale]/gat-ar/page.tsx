import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { gatCanonicalPath } from "@/lib/tracks/redirects";

// GAT no longer has a separate Arabic route — it's one canonical, English-medium
// page. This route stays only to redirect old links/bookmarks forward.
export default async function GatArabicRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  redirect(gatCanonicalPath(rawLocale as Locale));
}
