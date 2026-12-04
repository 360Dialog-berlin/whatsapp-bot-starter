import { DEFAULT_API_URL, registerWebhook } from "@360dialog/chat-adapter";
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

export function webhookUrl(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${WEBHOOK_PATH}`;
}

// Sets the number's webhook to this deployment, replacing the current one
export async function setWebhook(env: BotEnv, baseUrl: string): Promise<string> {
  const url = webhookUrl(baseUrl);
  await registerWebhook({ url, apiKey: env.D360_API_KEY }); // gitleaks:allow
  return url;
}

// Sets the webhook only if the number has none or already uses this one, so a
// visitor can't move it back after the owner pointed it somewhere else
export async function claimWebhook(env: BotEnv, baseUrl: string): Promise<boolean> {
  const url = webhookUrl(baseUrl);
  const current = await getWebhook(env);
  if (current && current !== url) return false;
  if (!current) await registerWebhook({ url, apiKey: env.D360_API_KEY }); // gitleaks:allow
  return true;
}

async function getWebhook(env: BotEnv): Promise<string | undefined> {
  const response = await fetch(`${DEFAULT_API_URL}/v1/configs/webhook`, {
    headers: { "D360-API-KEY": env.D360_API_KEY ?? "" }, // gitleaks:allow
  });
  if (response.status === 404) return undefined;
  if (!response.ok) {
    throw new Error(`Could not read the 360Dialog webhook: HTTP ${response.status}`);
  }
  const { url } = (await response.json()) as { url?: string };
  return url || undefined;
}
