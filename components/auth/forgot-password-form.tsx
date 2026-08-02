"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction, type ActionState } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";

export function ForgotPasswordForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const action = forgotPasswordAction.bind(null, locale);
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <AuthCard title={t(dict, "auth.forgotPassword.title")}>
      {state?.errorKey && <FormMessage text={t(dict, `auth.messages.${state.errorKey}`)} />}
      {state?.successKey && (
        <FormMessage tone="success" text={t(dict, `auth.messages.${state.successKey}`)} />
      )}
      <form action={formAction} className="space-y-4">
        <Field label={t(dict, "auth.forgotPassword.email")} name="email" type="email" autoComplete="email" />
        <SubmitButton>{t(dict, "auth.forgotPassword.submit")}</SubmitButton>
      </form>
      <Link href={`/${locale}/login`} className="mt-6 inline-block text-sm text-purple-soft hover:underline">
        {t(dict, "auth.forgotPassword.backToLogin")}
      </Link>
    </AuthCard>
  );
}
