import type { BotMethod } from "./base.js";
import { dededeMethod } from "./dedede.js";
import { diceMethod } from "./dice.js";
import { radixMethod } from "./radix.js";

export const methods: BotMethod[] = [dededeMethod, diceMethod, radixMethod];

export * from "./base.js";
