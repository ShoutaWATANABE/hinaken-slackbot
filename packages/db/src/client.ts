import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema.js";

let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb(dbPath: string) {
  if (!db) {
    const sqlite = new Database(dbPath);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("busy_timeout = 5000");
    db = drizzle(sqlite, { schema });
  }
  return db;
}

export function closeDb() {
  if (db) {
    // drizzle does not expose the underlying sqlite directly; better-sqlite3
    // will close on process exit. For tests we recreate the connection.
    db = null;
  }
}

export * from "./schema.js";
