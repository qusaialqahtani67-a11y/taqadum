import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { t } from "@/lib/i18n/t";

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const { token } = await searchParams;
  const dict = await getDictionary(locale);

  if (!token) {
    return (
      <AuthCard title={t(dict, "auth.resetPassword.title")}>
        <FormMessage text={t(dict, "auth.messages.reset_link_invalid")} />
      </AuthCard>
    );
  }

  return <ResetPasswordForm locale={locale} dict={dict} token={token} />;
}
