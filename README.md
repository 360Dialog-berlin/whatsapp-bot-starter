# WhatsApp bot starter for 360Dialog

A WhatsApp echo bot you can deploy in one click. It's built on [Chat SDK](https://chat-sdk.dev) and [`@360dialog/chat-adapter`](https://github.com/360Dialog-berlin/chat-adapter).

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/360dialog-whatsapp-bot)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/360Dialog-berlin/whatsapp-bot-starter)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/360Dialog-berlin/whatsapp-bot-starter)

## What you need

- `D360_API_KEY`: Your channel's API key from the 360Dialog Hub. See [API keys](https://docs.360dialog.com/docs/hub/api-key).
- `D360_WEBHOOK_SECRET`: Your platform secret from the 360Dialog Hub. The bot rejects webhooks without a valid `x-360dialog-signature`.

## What happens when you deploy

1. The platform copies this repo into your account, asks for the two values above and deploys.
2. The bot sets your number's webhook to `https://<your-app>/webhook`. On Railway and Render this happens at startup. On Cloudflare it happens the first time you open the worker's URL, and only if the number has no webhook yet. If it already has one, the page tells you to set it in the Hub.
3. Send a WhatsApp message to your number. The bot replies with `You said: ...`.

**This replaces your number's current webhook.** If the number already sends webhooks somewhere else, use a test number, or set `D360_AUTO_WEBHOOK=false` and set the webhook yourself in the Hub as a multi-webhook.

## Run it locally

```sh
npm install
cp .env.example .env    # fill in both values
npm run dev             # Node server on http://localhost:3000
```

360Dialog can only reach a public HTTPS URL, so expose the port with a tunnel (for example `cloudflared tunnel --url http://localhost:3000`) and start with `PUBLIC_URL=<tunnel URL>` to point the webhook there.

For the Workers version, copy `.dev.vars.example` to `.dev.vars` and run `npm run dev:worker`.

## Changing the bot

The bot is in [`src/bot.ts`](src/bot.ts). Replace the echo with your own logic:

```ts
// First message of a chat
bot.onNewMention(async (thread, message) => {
  await thread.subscribe();
  await thread.post(await answer(message.text));
});

// Every message after that
bot.onSubscribedMessage(async (thread, message) => {
  await thread.post(await answer(message.text));
});
```

- Buttons and lists: Post a Chat SDK `Card` with `Button`s or a `Select`. See the [adapter README](https://github.com/360Dialog-berlin/chat-adapter#sending).
- Templates: Outside the 24-hour customer service window you can only send templates. Use `bot.getAdapter("whatsapp").sendTemplate(...)`.
- State: The starter keeps state in memory, which is lost on restart. To keep conversations, use [`@chat-adapter/state-redis`](https://chat-sdk.dev/adapters/official/redis) or [`@chat-adapter/state-pg`](https://chat-sdk.dev/adapters/official/postgres).

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `D360_API_KEY` | Yes | Channel API key |
| `D360_WEBHOOK_SECRET` | Yes | Webhook signing secret |
| `D360_AUTO_WEBHOOK` | No | Set to `false` to stop the bot from setting the number's webhook |
| `PUBLIC_URL` | No | Public URL of a Node deployment. Railway and Render set their own |
| `PORT` | No | Node server port. Defaults to `3000` |

## Files

| File | Used by |
| --- | --- |
| `src/bot.ts` | The bot, used by both runtimes |
| `src/server.ts` | Node server for Railway, Render and local runs |
| `src/worker.ts`, `wrangler.jsonc`, `.dev.vars.example` | Cloudflare Workers |
| `render.yaml` | Render. Auto-deploy is off |
| `railway.json` | Railway |

## License

MIT
