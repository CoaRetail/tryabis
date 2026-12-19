import postgres from "postgres";

let client: ReturnType<typeof postgres> | null = null;

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!client) {
    client = postgres(url, {
      max: 1,
      idle_timeout: 20,
      connect_timeout: 8,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
    });
  }
  return client;
}

export async function ensureSchema() {
  const sql = getSql();
  if (!sql) return false;
  await sql`
    CREATE TABLE IF NOT EXISTS map_entries (
      receipt TEXT PRIMARY KEY NOT NULL,
      country TEXT NOT NULL CHECK (char_length(country) = 2)
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS by_country ON map_entries (country)`;
  await sql`
    CREATE TABLE IF NOT EXISTS map_totals (
      country TEXT PRIMARY KEY NOT NULL,
      n INTEGER NOT NULL CHECK (n >= 1)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS map_rate (
      bucket TEXT PRIMARY KEY NOT NULL,
      n INTEGER NOT NULL CHECK (n >= 1),
      window_start TIMESTAMPTZ NOT NULL
    )
  `;
  return true;
}
