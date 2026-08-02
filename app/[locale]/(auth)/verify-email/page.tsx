import Link from "next/link";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { consumeToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db/prisma";
import { t } from "@/lib/i18n/t";

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ sent?: string; email?: string; token?: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const { sent, email, token } = await searchParams;
  const dict = await getDictionary(locale);

  if (token) {
    const userId = await consumeToken(token, "email_verification");
    if (userId) {
      await prisma.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
      return (
        <AuthCard title={t(dict, "auth.verifyEmail.successTitle")}>
          <FormMessage tone="success" text={t(dict, "auth.verifyEmail.successMessage")} />
          <Link href={`/${locale}/login`} className="mt-2 inline-block text-sm text-purple-soft hover:underline">
            {t(dict, "auth.verifyEmail.goToLogin")}
          </Link>
        </AuthCard>
      );
    }
    return (
      <AuthCard title={t(dict, "auth.verifyEmail.failTitle")}>
        <FormMessage text={t(dict, "auth.verifyEmail.failMessage")} />
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t(dict, "auth.verifyEmail.title")}>
      <p className="text-sm text-muted mb-6">{t(dict, "auth.verifyEmail.sentMessage")}</p>
      {sent === "1" && email && <ResendVerificationButton locale={locale} dict={dict} email={email} />}
    </AuthCard>
  );
}
