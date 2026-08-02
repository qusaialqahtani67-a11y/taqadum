import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { getCurrentUser } from "@/lib/auth/guards";
import { logoutAction } from "@/app/[locale]/(auth)/actions";

export async function NavBar({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const user = await getCurrentUser();

  const links = [
    { href: `/${locale}`, label: t(dict, "nav.home") },
    { href: `/${locale}/agents`, label: t(dict, "nav.agents") },
    { href: `/${locale}/gat-ar`, label: t(dict, "nav.gatArabic") },
    { href: `/${locale}/gat-en`, label: t(dict, "nav.gatEnglish") },
    { href: `/${locale}/saat-ar`, label: t(dict, "nav.saatArabic") },
    { href: `/${locale}/saat-en`, label: t(dict, "nav.saatEnglish") },
    ...(user ? [{ href: `/${locale}/dashboard`, label: t(dict, "nav.dashboard") }] : []),
    ...(user?.role === "admin" ? [{ href: `/${locale}/admin`, label: t(dict, "nav.admin") }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-[rgba(242,242,242,0.92)] backdrop-blur-md">
      <div className="signal-shell">
        <details className="group md:hidden">
          <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between py-3">
            <BrandMark locale={locale} dict={dict} />
            <span
              className="flex h-11 w-11 items-center justify-center border border-border text-lg group-open:bg-foreground group-open:text-background"
              aria-hidden
            >
              ≡
            </span>
          </summary>
          <nav className="flex flex-col border-t border-border pb-5 pt-3">
            <NavLinks links={links} mobile />
            <div className="mt-3 flex items-center gap-3 border-t border-border pt-4">
              <AuthLinks locale={locale} dict={dict} user={user} />
            </div>
          </nav>
        </details>

        <div className="hidden min-h-[78px] items-center justify-between gap-6 md:flex">
          <BrandMark locale={locale} dict={dict} />
          <nav className="flex flex-1 items-center justify-center gap-5 lg:gap-7">
            <NavLinks links={links} />
          </nav>
          <div className="flex items-center gap-4">
            <AuthLinks locale={locale} dict={dict} user={user} />
          </div>
        </div>
      </div>
    </header>
  );
}

function BrandMark({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <Link href={`/${locale}`} className="group flex items-center gap-3" aria-label={t(dict, "common.appName")}>
      <span
        className="flex h-8 w-8 items-center justify-center bg-foreground font-[family-name:var(--font-display-latin)] text-sm font-bold text-background"
        aria-hidden
      >
        T
      </span>
      <span className="text-[13px] font-bold uppercase tracking-[0.24em] text-foreground group-hover:text-purple">
        {t(dict, "common.appName")}
      </span>
    </Link>
  );
}

function NavLinks({
  links,
  mobile = false,
}: {
  links: { href: string; label: string }[];
  mobile?: boolean;
}) {
  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={
            mobile
              ? "border-b border-border py-3 text-xs font-medium uppercase tracking-[0.1em] text-foreground"
              : "text-[11px] font-medium uppercase tracking-[0.1em] text-muted hover:text-foreground"
          }
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}

function AuthLinks({
  locale,
  dict,
  user,
}: {
  locale: Locale;
  dict: Dictionary;
  user: Awaited<ReturnType<typeof getCurrentUser>>;
}) {
  if (user) {
    return (
      <form action={logoutAction.bind(null, locale)}>
        <button type="submit" className="signal-button-secondary !min-h-10 !px-4 !py-2">
          {t(dict, "nav.logout")}
        </button>
      </form>
    );
  }

  return (
    <>
      <Link
        href={`/${locale}/login`}
        className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted hover:text-foreground"
      >
        {t(dict, "nav.login")}
      </Link>
      <Link href={`/${locale}/register`} className="signal-button-primary !min-h-10 !px-5 !py-2.5">
        <span className="me-2 inline-block h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
        {t(dict, "nav.register")} →
      </Link>
    </>
  );
}
