import { eq } from "drizzle-orm";
import type { DrizzleDB } from "../types.js";
import { botMethods, type BotMethodRow } from "../schema.js";
import { METHOD_IDS, type MethodId } from "@slackbot/shared";

export class MethodRepository {
  constructor(private db: DrizzleDB) {}

  list(): BotMethodRow[] {
    return this.db.select().from(botMethods).all();
  }

  get(methodId: MethodId): BotMethodRow | undefined {
    return this.db.select().from(botMethods).where(eq(botMethods.method_id, methodId)).get();
  }

  setEnabled(methodId: MethodId, enabled: boolean): BotMethodRow {
    const existing = this.get(methodId);
    if (existing) {
      this.db
        .update(botMethods)
        .set({ enabled })
        .where(eq(botMethods.method_id, methodId))
        .run();
      return this.get(methodId)!;
    }
    const row = this.db
      .insert(botMethods)
      .values({ method_id: methodId, enabled })
      .returning()
      .get();
    return row;
  }

  /** Ensure all known methods exist in DB (idempotent). */
  seed(): void {
    for (const id of METHOD_IDS) {
      if (!this.get(id)) {
        this.db.insert(botMethods).values({ method_id: id, enabled: true }).run();
      }
    }
  }
}
