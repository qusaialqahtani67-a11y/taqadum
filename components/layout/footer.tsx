import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col gap-4 text-sm text-muted">
        <p className="max-w-3xl">{t(dict, "legal.disclaimer")}</p>
        <div className="flex flex-wrap gap-4">
          <Link href={`/${locale}/legal/terms`} className="hover:text-foreground">
            {t(dict, "legal.terms")}
          </Link>
          <Link href={`/${locale}/legal/privacy`} className="hover:text-foreground">
            {t(dict, "legal.privacy")}
          </Link>
          <Link href={`/${locale}/legal/ai-disclaimer`} className="hover:text-foreground">
            {t(dict, "legal.aiDisclaimer")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
