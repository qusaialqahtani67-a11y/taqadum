import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const packageJson = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);
const prismaSchema = await readFile(
  new URL("../prisma/schema.prisma", import.meta.url),
  "utf8",
);
const prismaRuntime = await readFile(
  new URL("../lib/db/prisma.ts", import.meta.url),
  "utf8",
);
const vercelConfig = JSON.parse(
  await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
);

test("local and Vercel builds generate Prisma before Next.js compiles", () => {
  assert.match(packageJson.scripts.build, /^prisma generate\s*&&\s*next build$/);
  assert.equal(vercelConfig.buildCommand, "npm run vercel-build");
  assert.match(
    packageJson.scripts["vercel-build"],
    /^node scripts\/ensure-production-schema\.mjs\s*&&\s*prisma generate\s*&&\s*next build$/,
  );
});

test("production Prisma uses Supabase Postgres and Vercel integration variables", () => {
  assert.match(prismaSchema, /provider\s*=\s*"postgresql"/);
  assert.match(prismaRuntime, /POSTGRES_PRISMA_URL/);
  assert.match(prismaRuntime, /POSTGRES_URL/);
});
