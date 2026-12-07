import path from "node:path";
import dotenv from "dotenv";

// .env lives at the monorepo root, three levels above apps/admin/src/
dotenv.config({ path: path.resolve(import.meta.dirname, "../../../.env") });

export const config = {
  adminUsername: process.env.ADMIN_USERNAME ?? "admin",
  adminPassword: process.env.ADMIN_PASSWORD ?? "change-me",
  dbPath: process.env.DB_PATH ?? "./slackbot.sqlite",
  port: parseInt(process.env.PORT ?? "3000", 10),
};
