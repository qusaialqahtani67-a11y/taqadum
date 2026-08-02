import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Tajawal } from "next/font/google";
import "../globals.css";
import { LOCALES, hasLocale, directionForLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";
import { NavBar } from "@/components/layout/nav-bar";
import { Footer } from "@/components/layout/footer";

const latinFont = Geist({ variable: "--font-latin", subsets: ["latin"] });
const arabicFont = Tajawal({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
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
      className={`${latinFont.variable} ${arabicFont.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        style={{ fontFamily: locale === "ar" ? "var(--font-arabic)" : "var(--font-latin)" }}
      >
        <NavBar locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} />
      </body>
    </html>
  );
}
