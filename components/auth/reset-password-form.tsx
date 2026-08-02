"use client";

import { useActionState } from "react";
import { resetPasswordAction, type ActionState } from "@/app/[locale]/(auth)/actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";

export function ResetPasswordForm({
  locale,
  dict,
  token,
}: {
  locale: Locale;
  dict: Dictionary;
  token: string;
}) {
  const action = resetPasswordAction.bind(null, locale);
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <AuthCard title={t(dict, "auth.resetPassword.title")}>
      {state?.errorKey && <FormMessage text={t(dict, `auth.messages.${state.errorKey}`)} />}
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field
          label={t(dict, "auth.resetPassword.password")}
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
        />
        <SubmitButton>{t(dict, "auth.resetPassword.submit")}</SubmitButton>
      </form>
    </AuthCard>
  );
}
