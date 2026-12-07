import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import dotenv from "dotenv";
import * as schema from "./schema.js";

// .env lives at the monorepo root, three levels above packages/db/src/
dotenv.config({ path: path.resolve(import.meta.dirname, "../../../.env") });

const dbPath = process.env.DB_PATH ?? "./slackbot.sqlite";
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("busy_timeout = 5000");
const db = drizzle(sqlite, { schema });

migrate(db, { migrationsFolder: "./src/migrations" });
sqlite.close();
console.log("Migration complete.");
