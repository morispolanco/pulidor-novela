import { Pool, QueryResult, QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __pulidorPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __pulidorSchemaPromise: Promise<void> | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Falta la variable de entorno DATABASE_URL para conectar con PostgreSQL (Neon)."
    );
  }

  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

export function getPool(): Pool {
  if (!globalThis.__pulidorPgPool) {
    globalThis.__pulidorPgPool = createPool();
  }
  return globalThis.__pulidorPgPool;
}

async function initSchema(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      preferred_model TEXT NOT NULL DEFAULT 'nvidia/nemotron-3.5-super-vl:free',
      preferred_voice TEXT NOT NULL DEFAULT 'tercera_estrecha',
      last_novel_id UUID NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS novels (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      paragraphs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      closure_checks_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      active_highlight_id TEXT NULL,
      last_paragraph_index INTEGER NOT NULL DEFAULT 0,
      applied_count INTEGER NOT NULL DEFAULT 0,
      word_count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS novel_versions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      novel_id UUID NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      note TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      paragraphs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      word_count INTEGER NOT NULL DEFAULT 0,
      applied_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_novels_user_updated
      ON novels (user_id, updated_at DESC);

    CREATE INDEX IF NOT EXISTS idx_novel_versions_novel_created
      ON novel_versions (novel_id, created_at DESC);
  `);
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.__pulidorSchemaPromise) {
    globalThis.__pulidorSchemaPromise = initSchema().catch((err) => {
      globalThis.__pulidorSchemaPromise = undefined;
      throw err;
    });
  }
  return globalThis.__pulidorSchemaPromise;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  await ensureSchema();
  const pool = getPool();
  return pool.query<T>(text, params);
}
