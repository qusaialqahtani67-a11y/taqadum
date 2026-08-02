import "server-only";
import { prisma } from "@/lib/db/prisma";

const MAX_ATTEMPTS = Number(process.env.RATE_LIMIT_LOGIN_MAX ?? 5);
const WINDOW_SECONDS = Number(process.env.RATE_LIMIT_LOGIN_WINDOW_SECONDS ?? 900);

/** Checks recent failed attempts for this email+IP pair before a login is allowed. */
export async function isLoginRateLimited(email: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_SECONDS * 1000);
  const recentFailures = await prisma.loginAttempt.count({
    where: {
      email: email.toLowerCase(),
      ip,
      success: false,
      createdAt: { gte: since },
    },
  });
  return recentFailures >= MAX_ATTEMPTS;
}

export async function recordLoginAttempt(email: string, ip: string, success: boolean, userId?: string) {
  await prisma.loginAttempt.create({
    data: { email: email.toLowerCase(), ip, success, userId },
  });
}
