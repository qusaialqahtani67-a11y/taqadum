import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans_Arabic, Space_Grotesk } from "next/font/google";
import "../globals.css";
import { LOCALES, hasLocale, directionForLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";
import { NavBar } from "@/components/layout/nav-bar";
import { Footer } from "@/components/layout/footer";

const bodyFont = Archivo({
  variable: "--font-body-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const displayFont = Space_Grotesk({
  variable: "--font-display-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const arabicFont = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "TAQADUM — Prepare Smarter. Achieve Higher.",
  description: "GAT (Qudarat) practice and mock exams in Arabic and English.",
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const direction = directionForLocale(locale);
  const dict = await getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={direction}
      className={`${bodyFont.variable} ${displayFont.variable} ${arabicFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <NavBar locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} />
      </body>
    </html>
  );
}
