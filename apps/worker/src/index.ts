import { closeApproaches } from "./api.ts";
import type { Env } from "./env.ts";
import { refreshSavedWeek } from "./hourly-job.ts";

function notFound() {
  return new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}

/** Everything except static files, which Cloudflare serves before this runs */
async function route(request: Request, env: Env): Promise<Response> {
  const { hostname, pathname } = new URL(request.url);
  const isOurs = pathname.startsWith("/api/") || pathname.startsWith("/assets/");
  // The page, for addresses such as /close-approach-info
  if (!isOurs) return env.ASSETS.fetch(request);

  const response =
    pathname === "/api/close-approaches"
      ? await closeApproaches(env)
      : notFound();
  // Static files get this from apps/web/public/_headers instead
  if (hostname.endsWith(".workers.dev")) {
    response.headers.set("X-Robots-Tag", "noindex");
  }
  return response;
}

export default {
  fetch: route,

  async scheduled(_controller, env) {
    if (env.DATA_SOURCE === "jpl") await refreshSavedWeek(env);
  },
} satisfies ExportedHandler<Env>;
