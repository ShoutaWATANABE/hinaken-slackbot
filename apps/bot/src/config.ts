import "dotenv/config";

export const config = {
  slackBotToken: process.env.SLACK_BOT_TOKEN,
  slackAppToken: process.env.SLACK_APP_TOKEN,
  dbPath: process.env.DB_PATH ?? "./slackbot.sqlite",
  channelCreatedNotifyChannelId: process.env.CHANNEL_CREATED_NOTIFY_CHANNEL_ID,
};
