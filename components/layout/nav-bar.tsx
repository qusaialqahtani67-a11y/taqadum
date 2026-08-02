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
    { href: `/${locale}/gat-ar`, label: t(dict, "nav.gatArabic") },
    { href: `/${locale}/gat-en`, label: t(dict, "nav.gatEnglish") },
    { href: `/${locale}/saat-ar`, label: t(dict, "nav.saatArabic") },
    { href: `/${locale}/saat-en`, label: t(dict, "nav.saatEnglish") },
    ...(user ? [{ href: `/${locale}/dashboard`, label: t(dict, "nav.dashboard") }] : []),
    ...(user?.role === "admin" ? [{ href: `/${locale}/admin`, label: t(dict, "nav.admin") }] : []),
  ];

  return (
    <header className="border-b border-border bg-surface/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <details className="group md:hidden">
          <summary className="flex items-center justify-between py-4 cursor-pointer list-none">
            <BrandMark locale={locale} dict={dict} />
            <span className="text-muted text-sm">☰</span>
          </summary>
          <nav className="flex flex-col gap-3 pb-4">
            <NavLinks links={links} />
            <AuthLinks locale={locale} dict={dict} user={user} />
          </nav>
        </details>

        <div className="hidden md:flex items-center justify-between h-16">
          <BrandMark locale={locale} dict={dict} />
          <nav className="flex items-center gap-6">
            <NavLinks links={links} />
          </nav>
          <div className="flex items-center gap-3">
            <AuthLinks locale={locale} dict={dict} user={user} />
          </div>
        </div>
      </div>
    </header>
  );
}

function BrandMark({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <Link href={`/${locale}`} className="flex items-center gap-2 font-bold text-lg">
      <span className="inline-block h-3 w-3 gradient-brand rounded-sm rotate-45" aria-hidden />
      <span className="text-gradient-brand">{t(dict, "common.appName")}</span>
    </Link>
  );
}

function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="text-sm text-muted hover:text-foreground transition-colors"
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
        <button
          type="submit"
          className="text-sm rounded-full border border-border px-4 py-1.5 text-muted hover:text-foreground hover:border-purple-soft transition-colors"
        >
          {t(dict, "nav.logout")}
        </button>
      </form>
    );
  }

  return (
    <>
      <Link href={`/${locale}/login`} className="text-sm text-muted hover:text-foreground">
        {t(dict, "nav.login")}
      </Link>
      <Link
        href={`/${locale}/register`}
        className="text-sm rounded-full gradient-brand px-4 py-1.5 font-medium text-white"
      >
        {t(dict, "nav.register")}
      </Link>
    </>
  );
}
