import { registerWebhook } from "@360dialog/chat-adapter";
import { type Bot, type BotEnv, createBot, WEBHOOK_PATH } from "./bot.js";

// Routes shared by the Node server and the worker
export function createApp(env: BotEnv) {
  let bot: Bot | null = null;

  return async function handle(
    request: Request,
    waitUntil?: (task: Promise<unknown>) => void
  ): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === WEBHOOK_PATH) {
      bot ??= createBot(env);
      return bot.webhooks.whatsapp(request, waitUntil ? { waitUntil } : undefined);
    }
    if (pathname === "/" && request.method === "GET") {
      return new Response("360Dialog WhatsApp bot is running", { status: 200 });
    }
    return new Response("Not found", { status: 404 });
  };
}

// Sets the number's webhook to this deployment, replacing the current one
export async function setWebhook(env: BotEnv, baseUrl: string): Promise<string> {
  const url = new URL(WEBHOOK_PATH, baseUrl).toString();
  await registerWebhook({ url, apiKey: env.D360_API_KEY }); // gitleaks:allow
  return url;
}
