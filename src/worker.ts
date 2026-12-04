import { claimWebhook, createApp, webhookUrl } from "./app.js";
import type { BotEnv } from "./bot.js";

const RETRY_MS = 60_000;

let app: ReturnType<typeof createApp> | null = null;
let webhookCheck: Promise<boolean> | null = null;
let retryAt = 0;

export default {
  async fetch(request: Request, env: BotEnv, ctx: ExecutionContext): Promise<Response> {
    app ??= createApp(env);

    // Workers have no startup hook, so the webhook is set on the first visit to /.
    // request.url comes from Cloudflare's routing, not from a client header.
    const { pathname, origin } = new URL(request.url);
    if (pathname === "/" && request.method === "GET" && env.D360_AUTO_WEBHOOK !== "false") {
      if (!webhookCheck && Date.now() < retryAt) {
        return new Response("Could not set the 360Dialog webhook. Try again in a minute", { status: 503 });
      }
      webhookCheck ??= claimWebhook(env, origin).catch((error) => {
        webhookCheck = null;
        retryAt = Date.now() + RETRY_MS;
        throw error;
      });
      try {
        const url = webhookUrl(origin);
        return new Response(
          (await webhookCheck)
            ? `360Dialog WhatsApp bot is running. Webhook set to ${url}`
            : `360Dialog WhatsApp bot is running, but your number's webhook points somewhere else. To use this bot, set it to ${url} in the 360Dialog Hub`
        );
      } catch (error) {
        console.error("Could not set the 360Dialog webhook:", error);
        return new Response("Could not set the 360Dialog webhook. Check the worker logs", { status: 502 });
      }
    }

    return app(request, (task) => ctx.waitUntil(task));
  },
} satisfies ExportedHandler<BotEnv>;
