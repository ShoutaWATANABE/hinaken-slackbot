import type { BotMethod, MethodContext, MethodResult } from "./base.js";

const ADMIN_URL = "https://hinaken-slackbot-admin.oratake.uk/";

export const helpMethod: BotMethod = {
  id: "help",
  label: "ヘルプ",
  match(text: string): boolean {
    return /helpくれ|ヘルプくれ/i.test(text);
  },
  async execute(_text: string, _ctx: MethodContext): Promise<MethodResult> {
    return { text: ADMIN_URL };
  },
};
