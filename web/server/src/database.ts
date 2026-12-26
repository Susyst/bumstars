import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

/** Somewhere to run PostgreSQL. */
export interface Database {
  query<Row>(sql: string, values?: unknown[]): Promise<Row[]>;
  close(): Promise<void>;
}

/** A real PostgreSQL server, for the live game. */
class ServerDatabase implements Database {
  private readonly pool: pg.Pool;
  constructor(url: string) { this.pool = new pg.Pool({ connectionString: url }); }
  async query<Row>(sql: string, values: unknown[] = []): Promise<Row[]> { return (await this.pool.query(sql, values)).rows as Row[]; }
  close(): Promise<void> { return this.pool.end(); }
}

/** PostgreSQL inside this process, for development and tests. */
class LocalDatabase implements Database {
  constructor(private readonly lite: PGlite) {}
  async query<Row>(sql: string, values: unknown[] = []): Promise<Row[]> { return (await this.lite.query<Row>(sql, values)).rows; }
  close(): Promise<void> { return this.lite.close(); }
}

const TABLES = [
  "CREATE TABLE IF NOT EXISTS accounts (id uuid PRIMARY KEY, token_hash text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now())",
  "CREATE TABLE IF NOT EXISTS heroes (id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS heroes_by_account ON heroes (account_id)",
];

/** Uses the server at url, or else a folder. Without either, everything stays in memory. */
export async function openDatabase({ url, folder }: { url?: string; folder?: string }): Promise<Database> {
  if (!url && folder) mkdirSync(folder, { recursive: true });
  const database = url ? new ServerDatabase(url) : new LocalDatabase(await PGlite.create(folder));
  for (const table of TABLES) await database.query(table);
  return database;
}
