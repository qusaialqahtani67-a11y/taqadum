import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <footer className="signal-dark-grid mt-0 border-t border-[rgba(255,255,255,0.08)]">
      <div className="signal-shell py-12 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <div className="mb-7 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center bg-background font-[family-name:var(--font-display-latin)] text-xl font-bold text-foreground">
                T
              </span>
              <span className="text-sm font-bold uppercase tracking-[0.24em]">
                {t(dict, "common.appName")}
              </span>
            </div>
            <p className="max-w-2xl text-sm leading-6 text-white/60">{t(dict, "legal.disclaimer")}</p>
          </div>

          <nav className="grid gap-0 border-t border-white/10 sm:grid-cols-3 md:border-s md:border-t-0">
            <FooterLink href={`/${locale}/legal/terms`}>{t(dict, "legal.terms")}</FooterLink>
            <FooterLink href={`/${locale}/legal/privacy`}>{t(dict, "legal.privacy")}</FooterLink>
            <FooterLink href={`/${locale}/legal/ai-disclaimer`}>
              {t(dict, "legal.aiDisclaimer")}
            </FooterLink>
          </nav>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-[10px] uppercase tracking-[0.14em] text-white/45">
          <span>{t(dict, "common.appName")} · Learning platform</span>
          <span>GAT · SAAT · العربية · English</span>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="border-b border-white/10 px-4 py-4 text-[11px] font-medium uppercase tracking-[0.1em] text-white/70 hover:bg-white hover:text-foreground sm:border-b-0 sm:border-e"
    >
      {children} →
    </Link>
  );
}
