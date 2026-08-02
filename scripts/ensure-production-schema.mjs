import { readFile } from "node:fs/promises";
import process from "node:process";
import pg from "pg";

const { Client } = pg;
const expectedTables = [
  "User",
  "VerificationToken",
  "LoginAttempt",
  "Track",
  "Section",
  "Topic",
  "Passage",
  "Question",
  "Choice",
  "PracticeSession",
  "SessionQuestion",
  "Answer",
  "AuditLog",
];

const connectionString =
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL ??
  process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("No PostgreSQL connection is configured for schema bootstrap.");
}

const databaseUrl = connectionString.includes("uselibpqcompat=")
  ? connectionString
  : `${connectionString}${connectionString.includes("?") ? "&" : "?"}uselibpqcompat=true`;

const client = new Client({ connectionString: databaseUrl });
await client.connect();

try {
  const result = await client.query(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY($1::text[])`,
    [expectedTables],
  );
  const existing = new Set(result.rows.map((row) => row.table_name));

  if (existing.size === expectedTables.length) {
    console.log("TAQADUM PostgreSQL schema already present; no changes required.");
  } else if (existing.size > 0) {
    const missing = expectedTables.filter((name) => !existing.has(name));
    throw new Error(
      `Refusing to modify a partial TAQADUM schema. Missing tables: ${missing.join(", ")}`,
    );
  } else {
    const migration = await readFile(
      new URL(
        "../prisma/migrations/20260802050000_init_postgresql/migration.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await client.query("BEGIN");
    try {
      await client.query(migration);
      await client.query("COMMIT");
      console.log("TAQADUM PostgreSQL schema created without altering existing Supabase tables.");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
} finally {
  await client.end();
}
