import { createApp, setWebhook } from "./app.js";
import type { BotEnv } from "./bot.js";

let app: ReturnType<typeof createApp> | null = null;
let webhookSet = false;

export default {
  async fetch(request: Request, env: BotEnv, ctx: ExecutionContext): Promise<Response> {
    app ??= createApp(env);

    // Workers have no startup hook, so the webhook is set on the first visit to /.
    // request.url comes from Cloudflare's routing, not from a client header.
    const { pathname, origin } = new URL(request.url);
    if (!webhookSet && pathname === "/" && request.method === "GET" && env.D360_AUTO_WEBHOOK !== "false") {
      try {
        const url = await setWebhook(env, origin);
        webhookSet = true;
        return new Response(`360Dialog WhatsApp bot is running. Webhook set to ${url}`);
      } catch (error) {
        return new Response(`Could not set the 360Dialog webhook: ${String(error)}`, { status: 502 });
      }
    }

    return app(request, (task) => ctx.waitUntil(task));
  },
} satisfies ExportedHandler<BotEnv>;
