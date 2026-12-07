import type { BotMethod, MethodContext, MethodResult } from "./base.js";

const DICE_RE = /^([1-9]\d*)D([1-9]\d*)$/i;

export const diceMethod: BotMethod = {
  id: "dice",
  label: "TRPGダイス",
  match(text: string): boolean {
    return DICE_RE.test(text.trim());
  },
  async execute(text: string, _ctx: MethodContext): Promise<MethodResult> {
    const match = text.trim().match(DICE_RE);
    if (!match) return { text: "不正な入力です。" };
    const n = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const rolls: number[] = [];
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(Math.random() * m) + 1;
      rolls.push(r);
      sum += r;
    }
    return { text: `${rolls.join(",")} \nsum: ${sum}` };
  },
};
