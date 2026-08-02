import "server-only";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
};

/**
 * Minimal transactional-email abstraction. With EMAIL_SERVER unset (the
 * local-dev default), it logs the message instead of sending it, so
 * verification/reset flows are testable without a real provider. Swap the
 * body of the `else` branch for a real SMTP/API call once EMAIL_SERVER is set.
 */
export async function sendEmail({ to, subject, text }: SendEmailInput) {
  if (!process.env.EMAIL_SERVER) {
    console.log(`[email:dev] to=${to} subject="${subject}"\n${text}`);
    return;
  }

  throw new Error(
    "EMAIL_SERVER is set but no real email provider is wired up yet. " +
      "Implement the send call here (e.g. SMTP via nodemailer, or an HTTP API like Resend)."
  );
}
