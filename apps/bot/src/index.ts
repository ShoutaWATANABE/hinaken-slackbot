import { App } from "@slack/bolt";
import { getDb, MethodRepository } from "@slackbot/db";
import { config } from "./config.js";
import { methods } from "./methods/index.js";
import { createDispatcher } from "./dispatcher.js";

async function main() {
  if (!config.slackBotToken || !config.slackAppToken) {
    console.error("Missing SLACK_BOT_TOKEN or SLACK_APP_TOKEN");
    process.exit(1);
  }

  const db = getDb(config.dbPath);
  const methodRepo = new MethodRepository(db);
  methodRepo.seed();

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
    const channelId = config.channelCreatedNotifyChannelId;
    if (!channelId) {
      console.warn("CHANNEL_CREATED_NOTIFY_CHANNEL_ID not set; skipping channel_created notification");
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

  await app.start();
  console.log("Slack bot started in Socket Mode");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
