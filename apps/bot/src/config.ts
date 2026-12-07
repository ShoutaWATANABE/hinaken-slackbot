import path from "node:path";
import dotenv from "dotenv";

// .env lives at the monorepo root, three levels above apps/bot/src/
dotenv.config({ path: path.resolve(import.meta.dirname, "../../../.env") });

export const config = {
  slackBotToken: process.env.SLACK_BOT_TOKEN,
  slackAppToken: process.env.SLACK_APP_TOKEN,
  dbPath: process.env.DB_PATH ?? "./slackbot.sqlite",
  channelCreatedNotifyChannelId: process.env.CHANNEL_CREATED_NOTIFY_CHANNEL_ID,
};
