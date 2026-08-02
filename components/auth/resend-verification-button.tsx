"use client";

import { useState, useTransition } from "react";
import { resendVerificationAction } from "@/app/[locale]/(auth)/actions";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import type { Locale } from "@/lib/i18n/config";

export function ResendVerificationButton({
  locale,
  dict,
  email,
}: {
  locale: Locale;
  dict: Dictionary;
  email: string;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await resendVerificationAction(locale, email);
            if (result?.successKey) setMessage(t(dict, `auth.messages.${result.successKey}`));
          })
        }
        className="rounded-full border border-border px-5 py-2 text-sm hover:border-purple-soft disabled:opacity-60"
      >
        {t(dict, "auth.verifyEmail.resendButton")}
      </button>
      {message && <p className="mt-3 text-sm text-success">{message}</p>}
    </div>
  );
}
