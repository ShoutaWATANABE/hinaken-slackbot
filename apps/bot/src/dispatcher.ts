import type { WebClient } from "@slack/web-api";
import type { DrizzleDB } from "@slackbot/db";
import { ChannelRepository, MethodRepository, EventRepository } from "@slackbot/db";
import type { BotMethod, MethodContext } from "./methods/base.js";

export interface DispatcherDeps {
  db: DrizzleDB;
  methods: BotMethod[];
  client: WebClient;
}

export function createDispatcher(deps: DispatcherDeps) {
  const channelRepo = new ChannelRepository(deps.db);
  const methodRepo = new MethodRepository(deps.db);
  const eventRepo = new EventRepository(deps.db);

  return async function dispatch(event: MethodContext["event"]): Promise<void> {
    // Skip bot messages and non-message subtypes.
    if (event.bot_id || event.subtype) return;
    if (!event.text) return;
    if (!event.channel) return;

    // Deduplicate by event_id.
    if (event.event_id) {
      if (eventRepo.has(event.event_id)) return;
    }

    // Check channel monitoring status.
    const channel = channelRepo.get(event.channel);
    if (!channel || !channel.enabled) return;

    // Take a snapshot of enabled methods.
    const enabledMethods = new Set(
      methodRepo
        .list()
        .filter((m) => m.enabled)
        .map((m) => m.method_id)
    );

    // First-match dispatch.
    for (const method of deps.methods) {
      if (!enabledMethods.has(method.id)) continue;
      if (!method.match(event.text)) continue;
      try {
        const result = await method.execute(event.text, { event, client: deps.client });
        if (result?.text) {
          await deps.client.chat.postMessage({
            channel: event.channel,
            text: result.text,
            ...(result.username && { username: result.username }),
            ...(result.iconUrl && { icon_url: result.iconUrl }),
          });
        }
      } catch (err) {
        console.error(`Method ${method.id} failed:`, err);
      }
      if (event.event_id) {
        eventRepo.mark(event.event_id);
      }
      return;
    }

    if (event.event_id) {
      eventRepo.mark(event.event_id);
    }
  };
}
