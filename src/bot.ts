import { createD360Adapter } from "@360dialog/chat-adapter";
import { createMemoryState } from "@chat-adapter/state-memory";
import { Chat } from "chat";

export interface BotEnv {
  D360_API_KEY?: string;
  D360_WEBHOOK_SECRET?: string;
  D360_VERIFY_SIGNATURES?: string;
  /** Set to "false" to stop the starter from setting the number's webhook. */
  D360_AUTO_WEBHOOK?: string;
}

// Echoes every message back. Replace the handlers with your own logic.
// Memory state is lost on restart; use @chat-adapter/state-redis or
// @chat-adapter/state-pg to keep conversations.
export function createBot(env: BotEnv) {
  const bot = new Chat({
    userName: "whatsapp-starter",
    adapters: {
      whatsapp: createD360Adapter({
        apiKey: env.D360_API_KEY,
        webhookSecret: env.D360_WEBHOOK_SECRET || undefined,
        verifySignatures: env.D360_VERIFY_SIGNATURES !== "false",
      }),
    },
    state: createMemoryState(),
  });

  // WhatsApp chats are DMs, so the first message of a chat counts as a mention.
  bot.onNewMention(async (thread, message) => {
    await thread.subscribe();
    await thread.post(`You said: ${message.text}`);
  });

  bot.onSubscribedMessage(async (thread, message) => {
    await thread.post(`You said: ${message.text}`);
  });

  return bot;
}

export type Bot = ReturnType<typeof createBot>;

export const WEBHOOK_PATH = "/webhook";
