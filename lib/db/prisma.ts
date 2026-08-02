import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

// Release 1 runs on local SQLite (DATABASE_URL="file:...") by default. Production
// is expected to switch prisma/schema.prisma's `datasource` provider to
// "postgresql", run a fresh `prisma migrate dev` against that database, and set
// DATABASE_URL to a postgres:// connection string — see README for the full
// switch-over steps. This file only picks the matching *driver adapter* at
// runtime; it does not change which SQL dialect the migrations were written for.
function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = url.startsWith("file:")
    ? new PrismaLibSql({ url })
    : new PrismaPg({ connectionString: url });

  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
