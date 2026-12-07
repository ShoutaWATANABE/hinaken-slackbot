import type { BotMethod, MethodContext, MethodResult } from "./base.js";

const DAI_CHARS = ["ダ", "ヂ", "ヅ", "デ", "ド"];
const WIN = "デデデ";
const WIN_TEXT = ":tada: :dedede: デデデ大王 :dedede: :tada:";

function randomDai(): string {
  return DAI_CHARS[Math.floor(Math.random() * DAI_CHARS.length)];
}

function generateOne(): string {
  return randomDai() + randomDai() + randomDai();
}

// Override the bot's icon and name for dedede replies.
// When unset, Slack uses the app's default bot icon and name.
const DEDEDE_ICON_URL = "https://example.com/dedede-icon.png";
const DEDEDE_NAME = "デデデ大王";

export const dededeMethod: BotMethod = {
  id: "dedede",
  label: "デデデN連ガチャ",
  match(text: string): boolean {
    return /デデデ([1-9]|[1-9]\d+)連/i.test(text);
  },
  async execute(text: string, _ctx: MethodContext): Promise<MethodResult> {
    const match = text.match(/デデデ([1-9]|[1-9]\d+)連/i);
    if (!match) return { text: "不正な入力です。" };
    const n = parseInt(match[1], 10);
    const hasSsr = /ssr確定\s?デ/i.test(text);

    const results: string[] = [];
    for (let i = 0; i < n; i++) {
      const s = generateOne();
      results.push(s === WIN ? WIN_TEXT : `${s}大王`);
    }

    if (hasSsr) {
      const idx = Math.floor(Math.random() * n);
      results[idx] = WIN_TEXT;
    }

    if (n > 20) {
      const winCount = results.filter((r) => r === WIN_TEXT).length;
      return { text: `${WIN_TEXT} x ${winCount}/${n}`, name: DEDEDE_NAME, iconUrl: DEDEDE_ICON_URL };
    }
    return { text: results.join("\n"), name: DEDEDE_NAME, iconUrl: DEDEDE_ICON_URL };
  },
};
