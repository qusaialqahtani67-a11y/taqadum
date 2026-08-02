import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

/** Full current user record, or null when not signed in. Used by pages that render differently either way. */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}

/** For server actions / pages that require a signed-in user. Redirects rather than throwing so it's safe from Server Components. */
export async function requireUser(locale: string) {
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) redirect(`/${locale}/login`);
  return user;
}

/** Admin-only pages/actions. Never trust a hidden UI element alone — every admin route and action calls this. */
export async function requireAdmin(locale: string) {
  const user = await requireUser(locale);
  if (user.role !== "admin") redirect(`/${locale}`);
  return user;
}
