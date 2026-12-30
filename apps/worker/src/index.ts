import { Hono, type MiddlewareHandler } from "hono";

import { closeApproaches } from "./api.ts";
import { type Env, usesJpl } from "./env.ts";
import { refreshSavedWeek } from "./hourly-job.ts";

/** Static files get this from apps/web/public/_headers instead */
const noindexOnWorkersDev: MiddlewareHandler = async (c, next) => {
  await next();
  if (new URL(c.req.url).hostname.endsWith(".workers.dev")) {
    c.header("X-Robots-Tag", "noindex");
  }
};

const notFound = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });

/** Everything except static files, which Cloudflare serves before this runs */
const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", noindexOnWorkersDev);
app.use("/assets/*", noindexOnWorkersDev);

app.get("/api/close-approaches", (c) => closeApproaches(c.env));

// After the routes above, so only unknown addresses get here
app.all("/api/*", notFound);
app.all("/assets/*", notFound);

// The page, for addresses such as /close-approach-info
app.notFound((c) => c.env.ASSETS.fetch(c.req.raw));

// Cloudflare doesn't count these as Worker exceptions, because they are handled
app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Something went wrong" }, 500, {
    "Cache-Control": "no-store",
  });
});

export default {
  fetch: app.fetch,

  async scheduled(_controller, env) {
    if (usesJpl(env)) await refreshSavedWeek(env);
  },
} satisfies ExportedHandler<Env>;
