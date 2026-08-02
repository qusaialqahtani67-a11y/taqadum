import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const packageJson = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);

test("Vercel build generates the ignored Prisma client before Next.js compiles", () => {
  assert.match(
    packageJson.scripts.build,
    /^prisma generate\s*&&\s*next build$/,
  );
});
