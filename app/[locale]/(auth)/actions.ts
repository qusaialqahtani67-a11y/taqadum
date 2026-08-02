"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { issueToken, consumeToken } from "@/lib/auth/tokens";
import { isLoginRateLimited, recordLoginAttempt } from "@/lib/auth/rate-limit";
import { getClientIp } from "@/lib/auth/get-client-ip";
import { sendEmail } from "@/lib/email/send";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";

export type AuthMessageKey =
  | "invalid_input"
  | "email_taken"
  | "invalid_credentials"
  | "rate_limited"
  | "verify_required"
  | "reset_link_invalid"
  | "forgot_password_sent"
  | "resend_verification_sent";

export type ActionState = {
  errorKey?: AuthMessageKey;
  successKey?: AuthMessageKey;
} | null;

function appUrl() {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export async function registerAction(
  locale: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errorKey: "invalid_input" };
  }
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { errorKey: "email_taken" };
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: "student" },
  });

  const token = await issueToken(user.id, "email_verification");
  await sendEmail({
    to: user.email,
    subject: "Verify your TAQADUM account",
    text: `Welcome to TAQADUM. Verify your email: ${appUrl()}/${locale}/verify-email?token=${token}`,
  });

  redirect(`/${locale}/verify-email?sent=1&email=${encodeURIComponent(user.email)}`);
}

export async function loginAction(
  locale: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errorKey: "invalid_input" };
  }
  const { email, password } = parsed.data;
  const ip = await getClientIp();

  if (await isLoginRateLimited(email, ip)) {
    return { errorKey: "rate_limited" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    await recordLoginAttempt(email, ip, false);
    return { errorKey: "invalid_credentials" };
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    await recordLoginAttempt(email, ip, false, user.id);
    return { errorKey: "invalid_credentials" };
  }

  if (!user.emailVerified) {
    await recordLoginAttempt(email, ip, false, user.id);
    return { errorKey: "verify_required" };
  }

  await recordLoginAttempt(email, ip, true, user.id);
  await createSession({ userId: user.id, role: user.role as "student" | "admin" });

  redirect(user.role === "admin" ? `/${locale}/admin` : `/${locale}/dashboard`);
}

export async function logoutAction(locale: string) {
  await destroySession();
  redirect(`/${locale}`);
}

export async function forgotPasswordAction(
  locale: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { errorKey: "invalid_input" };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = await issueToken(user.id, "password_reset");
    await sendEmail({
      to: user.email,
      subject: "Reset your TAQADUM password",
      text: `Reset your password: ${appUrl()}/${locale}/reset-password?token=${token}`,
    });
  }

  // Same message whether or not the email exists, so this can't be used to enumerate accounts.
  return { successKey: "forgot_password_sent" };
}

export async function resetPasswordAction(
  locale: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errorKey: "invalid_input" };
  }

  const userId = await consumeToken(parsed.data.token, "password_reset");
  if (!userId) {
    return { errorKey: "reset_link_invalid" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

  redirect(`/${locale}/login?reset=1`);
}

export async function resendVerificationAction(locale: string, email: string): Promise<ActionState> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (user && !user.emailVerified) {
    const token = await issueToken(user.id, "email_verification");
    await sendEmail({
      to: user.email,
      subject: "Verify your TAQADUM account",
      text: `Verify your email: ${appUrl()}/${locale}/verify-email?token=${token}`,
    });
  }
  return { successKey: "resend_verification_sent" };
}
