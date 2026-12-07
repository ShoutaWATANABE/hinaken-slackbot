import { eq, lt } from "drizzle-orm";
import type { DrizzleDB } from "../types.js";
import { processedEvents, type ProcessedEventRow } from "../schema.js";

export class EventRepository {
  constructor(private db: DrizzleDB) {}

  has(eventId: string): boolean {
    return !!this.db.select().from(processedEvents).where(eq(processedEvents.event_id, eventId)).get();
  }

  mark(eventId: string): ProcessedEventRow {
    const now = new Date().toISOString();
    const existing = this.db
      .select()
      .from(processedEvents)
      .where(eq(processedEvents.event_id, eventId))
      .get();
    if (existing) return existing;
    return this.db
      .insert(processedEvents)
      .values({ event_id: eventId, processed_at: now })
      .onConflictDoNothing()
      .returning()
      .get() ?? this.db
      .select()
      .from(processedEvents)
      .where(eq(processedEvents.event_id, eventId))
      .get()!;
  }

  /** Remove processed events older than the given date. */
  cleanup(before: Date): void {
    const iso = before.toISOString();
    this.db.delete(processedEvents).where(lt(processedEvents.processed_at, iso)).run();
  }
}
