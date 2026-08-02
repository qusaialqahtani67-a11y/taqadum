import { readFile } from "node:fs/promises";
import process from "node:process";
import pg from "pg";

const { Client } = pg;
const coreTables = [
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

// Additive subscription-entitlement core — created independently of the
// core tables above so it can be layered onto an already-provisioned
// Supabase database without touching existing tables or data.
const subscriptionTables = ["Purchase", "PaymentEvent", "SubscriptionEntitlement"];
const agentTables = ["AgentDocument", "AgentChunk"];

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

async function existingTableNames(tableNames) {
  const result = await client.query(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY($1::text[])`,
    [tableNames],
  );
  return new Set(result.rows.map((row) => row.table_name));
}

async function applyMigration(relativePath) {
  const migration = await readFile(new URL(relativePath, import.meta.url), "utf8");
  await client.query("BEGIN");
  try {
    await client.query(migration);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function ensureTableGroup({ label, tableNames, migrationPath }) {
  const existing = await existingTableNames(tableNames);

  if (existing.size === tableNames.length) {
    console.log(`TAQADUM ${label} schema already present; no changes required.`);
    return;
  }

  if (existing.size > 0) {
    const missing = tableNames.filter((name) => !existing.has(name));
    throw new Error(`Refusing to modify a partial TAQADUM ${label} schema. Missing tables: ${missing.join(", ")}`);
  }

  await applyMigration(migrationPath);
  console.log(`TAQADUM ${label} schema created without altering existing Supabase tables.`);
}

try {
  await ensureTableGroup({
    label: "core",
    tableNames: coreTables,
    migrationPath: "../prisma/migrations/20260802050000_init_postgresql/migration.sql",
  });

  await ensureTableGroup({
    label: "subscription entitlement",
    tableNames: subscriptionTables,
    migrationPath: "../prisma/migrations/20260802060000_add_subscription_entitlements/migration.sql",
  });

  await ensureTableGroup({
    label: "isolated study-agent knowledge",
    tableNames: agentTables,
    migrationPath: "../prisma/migrations/20260802070000_add_isolated_study_agents/migration.sql",
  });
} finally {
  await client.end();
}
