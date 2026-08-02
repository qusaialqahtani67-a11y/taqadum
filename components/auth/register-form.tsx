"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type ActionState } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";

export function RegisterForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const action = registerAction.bind(null, locale);
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <AuthCard title={t(dict, "auth.register.title")}>
      {state?.errorKey && <FormMessage text={t(dict, `auth.messages.${state.errorKey}`)} />}
      <form action={formAction} className="space-y-4">
        <Field label={t(dict, "auth.register.name")} name="name" autoComplete="name" />
        <Field label={t(dict, "auth.register.email")} name="email" type="email" autoComplete="email" />
        <Field
          label={t(dict, "auth.register.password")}
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
        />
        <SubmitButton>{t(dict, "auth.register.submit")}</SubmitButton>
      </form>
      <p className="mt-6 text-sm text-muted">
        {t(dict, "auth.register.haveAccount")}{" "}
        <Link href={`/${locale}/login`} className="text-purple-soft hover:underline">
          {t(dict, "auth.register.loginLink")}
        </Link>
      </p>
    </AuthCard>
  );
}
