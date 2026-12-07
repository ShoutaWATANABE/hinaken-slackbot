import { eq } from "drizzle-orm";
import type { DrizzleDB } from "../types.js";
import { allowedChannels, type AllowedChannelRow } from "../schema.js";

export class ChannelRepository {
  constructor(private db: DrizzleDB) {}

  list(): AllowedChannelRow[] {
    return this.db.select().from(allowedChannels).all();
  }

  get(channelId: string): AllowedChannelRow | undefined {
    return this.db.select().from(allowedChannels).where(eq(allowedChannels.channel_id, channelId)).get();
  }

  upsert(channelId: string, channelName: string, enabled = true): AllowedChannelRow {
    const existing = this.get(channelId);
    if (existing) {
      this.db
        .update(allowedChannels)
        .set({ channel_name: channelName, enabled })
        .where(eq(allowedChannels.channel_id, channelId))
        .run();
      return this.get(channelId)!;
    }
    const row = this.db
      .insert(allowedChannels)
      .values({ channel_id: channelId, channel_name: channelName, enabled })
      .returning()
      .get();
    return row;
  }

  setEnabled(channelId: string, enabled: boolean): AllowedChannelRow | undefined {
    this.db
      .update(allowedChannels)
      .set({ enabled })
      .where(eq(allowedChannels.channel_id, channelId))
      .run();
    return this.get(channelId);
  }

  delete(channelId: string): void {
    this.db.delete(allowedChannels).where(eq(allowedChannels.channel_id, channelId)).run();
  }
}
