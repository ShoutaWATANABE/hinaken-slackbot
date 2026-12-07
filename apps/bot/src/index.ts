import { App } from "@slack/bolt";
import { getDb, MethodRepository, SettingsRepository } from "@slackbot/db";
import { config } from "./config.js";
import { methods } from "./methods/index.js";
import { createDispatcher } from "./dispatcher.js";

const NOTIFY_CHANNEL_KEY = "notify_channel_id";

async function main() {
  if (!config.slackBotToken || !config.slackAppToken) {
    console.error("Missing SLACK_BOT_TOKEN or SLACK_APP_TOKEN");
    process.exit(1);
  }

  const db = getDb(config.dbPath);
  const methodRepo = new MethodRepository(db);
  const settingsRepo = new SettingsRepository(db);
  methodRepo.seed();

  // One-time migration: seed notify_channel_id from env if not yet in DB.
  if (!settingsRepo.get(NOTIFY_CHANNEL_KEY) && config.notifyChannelIdEnv) {
    settingsRepo.set(NOTIFY_CHANNEL_KEY, config.notifyChannelIdEnv);
    console.log(`Seeded ${NOTIFY_CHANNEL_KEY} from env`);
  }

  const app = new App({
    token: config.slackBotToken,
    appToken: config.slackAppToken,
    socketMode: true,
  });

  const dispatch = createDispatcher({ db, methods, client: app.client as never });

  app.event("message", async ({ event }) => {
    await dispatch(event as never);
  });

  app.event("channel_created", async ({ event, client }) => {
    const channelId = settingsRepo.get(NOTIFY_CHANNEL_KEY)?.value;
    if (!channelId) {
      console.warn("notify_channel_id not set; skipping channel_created notification");
      return;
    }
    const name = (event as { name?: string }).name;
    const creator = (event as { creator?: string }).creator;
    if (!name || !creator) return;
    await client.chat.postMessage({
      channel: channelId,
      text: `<@${creator}> makes channel "#${name}"`,
    });
  });

  app.event("emoji_changed", async ({ event, client }) => {
    const ev = event as { subtype?: string; name?: string };
    if (ev.subtype !== "add" || !ev.name) return;
    const channelId = settingsRepo.get(NOTIFY_CHANNEL_KEY)?.value;
    if (!channelId) {
      console.warn("notify_channel_id not set; skipping emoji_changed notification");
      return;
    }
    await client.chat.postMessage({
      channel: channelId,
      text: `:tada: 新スタンプ :${ev.name}: が追加されました`,
    });
  });

  await app.start();
  console.log("Slack bot started in Socket Mode");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
