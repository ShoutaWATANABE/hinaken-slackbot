import { eq } from "drizzle-orm";
import type { DrizzleDB } from "../types.js";
import { appSettings, type AppSettingRow } from "../schema.js";

export class SettingsRepository {
  constructor(private db: DrizzleDB) {}

  list(): AppSettingRow[] {
    return this.db.select().from(appSettings).all();
  }

  get(key: string): AppSettingRow | undefined {
    return this.db.select().from(appSettings).where(eq(appSettings.key, key)).get();
  }

  set(key: string, value: string): AppSettingRow {
    const existing = this.get(key);
    if (existing) {
      this.db.update(appSettings).set({ value }).where(eq(appSettings.key, key)).run();
      return this.get(key)!;
    }
    const row = this.db.insert(appSettings).values({ key, value }).returning().get();
    return row;
  }

  delete(key: string): void {
    this.db.delete(appSettings).where(eq(appSettings.key, key)).run();
  }
}
