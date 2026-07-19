import "dotenv/config";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type Db = PgDatabase<PgQueryResultHKT, Record<string, never>>;

const DDL = [
  `CREATE TABLE IF NOT EXISTS workflows (
    id uuid PRIMARY KEY,
    client_name text NOT NULL DEFAULT '',
    department text NOT NULL DEFAULT '',
    industry text NOT NULL DEFAULT '',
    workflow_type text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft',
    platform text NOT NULL DEFAULT '',
    complexity_score integer NOT NULL DEFAULT 1,
    hours_saved_per_month real NOT NULL DEFAULT 0,
    monthly_value real NOT NULL DEFAULT 0,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS workflows_status_idx ON workflows (status)`,
  `CREATE INDEX IF NOT EXISTS workflows_client_idx ON workflows (client_name)`,
  `CREATE INDEX IF NOT EXISTS workflows_updated_idx ON workflows (updated_at)`,
];

export async function createDb(): Promise<{ db: Db; driver: "neon" | "pglite" }> {
  const url = process.env.DATABASE_URL;
  let db: Db;
  let driver: "neon" | "pglite";

  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    db = drizzle(neon(url)) as unknown as Db;
    driver = "neon";
  } else {
    const { mkdirSync } = await import("node:fs");
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    mkdirSync("./.data/pglite", { recursive: true });
    db = drizzle(new PGlite("./.data/pglite")) as unknown as Db;
    driver = "pglite";
  }

  for (const stmt of DDL) {
    await db.execute(sql.raw(stmt));
  }
  return { db, driver };
}
