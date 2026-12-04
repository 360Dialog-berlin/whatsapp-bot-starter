import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createApp, setWebhook } from "./app.js";

const env = process.env;
const port = Number(env.PORT ?? 3000);
const handle = createApp(env);

async function toRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
  }
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(name, v));
    else if (value !== undefined) headers.set(name, value);
  }
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  return new Request(`http://localhost${req.url ?? "/"}`, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
  });
}

async function send(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

const server = createServer(async (req, res) => {
  try {
    const pending: Promise<unknown>[] = [];
    await send(res, await handle(await toRequest(req), (task) => pending.push(task)));
    // Let background work finish after the response is sent.
    await Promise.allSettled(pending);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end("Internal error");
    }
  }
});

// Don't derive this from the Host header: It can be forged to move the webhook.
function publicUrl(): string | undefined {
  if (env.PUBLIC_URL) return env.PUBLIC_URL;
  if (env.RENDER_EXTERNAL_URL) return env.RENDER_EXTERNAL_URL;
  if (env.RAILWAY_PUBLIC_DOMAIN) return `https://${env.RAILWAY_PUBLIC_DOMAIN}`;
  return undefined;
}

server.listen(port, async () => {
  console.log(`Listening on port ${port}`);
  const base = publicUrl();
  if (env.D360_AUTO_WEBHOOK === "false") {
    return;
  }
  if (!base) {
    console.log("No public URL found (PUBLIC_URL). Set the webhook to <your URL>/webhook in the 360Dialog Hub.");
    return;
  }
  try {
    console.log(`360Dialog webhook set to ${await setWebhook(env, base)}`);
  } catch (error) {
    // Fail the deploy instead of running without webhooks. The platform restarts it.
    console.error("Could not set the 360Dialog webhook:", error);
    process.exit(1);
  }
});
