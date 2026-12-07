import type { WebClient } from "@slack/web-api";

export interface MethodContext {
  event: {
    type: string;
    text?: string;
    channel?: string;
    channel_type?: string;
    user?: string;
    bot_id?: string;
    subtype?: string;
    event_id?: string;
    ts?: string;
  };
  client: WebClient;
}

export interface MethodResult {
  text: string;
}

export interface BotMethod {
  id: string;
  label: string;
  match(text: string): boolean;
  execute(text: string, ctx: MethodContext): Promise<MethodResult | void>;
}
