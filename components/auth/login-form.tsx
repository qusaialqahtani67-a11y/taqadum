"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionState } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";

export function LoginForm({
  locale,
  dict,
  resetSuccess,
}: {
  locale: Locale;
  dict: Dictionary;
  resetSuccess?: boolean;
}) {
  const action = loginAction.bind(null, locale);
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <AuthCard title={t(dict, "auth.login.title")}>
      {resetSuccess && <FormMessage tone="success" text={t(dict, "auth.login.resetSuccess")} />}
      {state?.errorKey && <FormMessage text={t(dict, `auth.messages.${state.errorKey}`)} />}
      <form action={formAction} className="space-y-4">
        <Field label={t(dict, "auth.login.email")} name="email" type="email" autoComplete="email" />
        <Field
          label={t(dict, "auth.login.password")}
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <SubmitButton>{t(dict, "auth.login.submit")}</SubmitButton>
      </form>
      <div className="mt-6 flex flex-col gap-2 text-sm text-muted">
        <Link href={`/${locale}/forgot-password`} className="hover:text-foreground">
          {t(dict, "auth.login.forgotLink")}
        </Link>
        <p>
          {t(dict, "auth.login.noAccount")}{" "}
          <Link href={`/${locale}/register`} className="text-purple-soft hover:underline">
            {t(dict, "auth.login.registerLink")}
          </Link>
        </p>
      </div>
    </AuthCard>
  );
}
