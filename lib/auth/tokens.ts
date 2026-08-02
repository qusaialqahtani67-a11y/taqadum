import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/db/prisma";

export type TokenPurpose = "email_verification" | "password_reset";

const EXPIRY_HOURS: Record<TokenPurpose, number> = {
  email_verification: 24,
  password_reset: 1,
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a new token, invalidating any earlier unused ones for the same purpose. */
export async function issueToken(userId: string, purpose: TokenPurpose): Promise<string> {
  const rawToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + EXPIRY_HOURS[purpose] * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.verificationToken.updateMany({
      where: { userId, purpose, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.verificationToken.create({
      data: { userId, purpose, tokenHash: hashToken(rawToken), expiresAt },
    }),
  ]);

  return rawToken;
}

export async function consumeToken(rawToken: string, purpose: TokenPurpose) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });

  if (!record || record.purpose !== purpose || record.usedAt || record.expiresAt < new Date()) {
    return null;
  }

  await prisma.verificationToken.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  });

  return record.userId;
}
