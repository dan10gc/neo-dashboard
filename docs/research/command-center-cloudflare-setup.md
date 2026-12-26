# Cloudflare setup for the command center

Answers [#147](https://github.com/dan10gc/neo-dashboard/issues/147). Cloudflare's docs were checked on 2026-12-26. Nothing was deployed, no account was used, and no request was sent to JPL.

- **[tested]**: run here with Wrangler 4.177.0 against a mock JPL server that takes 500 ms and returns 32 KB. Local runs don't enforce plan limits.
- **[inferred]**: my reasoning or arithmetic, not stated by a source.
- Linked claims come from the linked page.

Domain, DNS and web hosting were researched on Dec 24 and are not repeated here.

## Recommendation

**One Worker serves the app and the API. It has one Durable Object and one Cron Trigger. Start on the Free plan.**

| Piece | Job |
| --- | --- |
| Static assets | The built web app |
| Worker | `/api/*` on the same domain, so there is no CORS |
| One Durable Object, `JplGateway` | The only code that calls JPL. It queues requests and stores results in its own SQLite database |
| One Cron Trigger, every 10 minutes | Tells the object to refresh up to 10 out-of-date asteroids |
| One secret | The NASA key, if NeoWs is still used |

Leave out KV, D1, R2, Queues, Workflows and Workers Cache. [Triggers for adding them](#when-to-add-each-extra-piece) are below.

**The Durable Object depends on [#146](https://github.com/dan10gc/neo-dashboard/issues/146).** It is needed because a visitor's location lookup can happen while the schedule is also calling JPL. If Sky Watch ends up making no JPL request per visitor, Cron plus KV is enough and the object can go.

```
Browser ── files ─────────────► static assets
        └─ /api/* ─► Worker ──► JplGateway ──► JPL, one request at a time
                       Cron ──►  (queue + SQLite)
```

## One Worker or separate deployments

| | One Worker | Web Worker + API Worker | Web on Cloudflare, API elsewhere |
| --- | --- | --- | --- |
| Browser access | Same origin | Same origin, with an `/api/*` route | CORS, or a proxy |
| App and API versions | Deploy together | Can drift apart | Can drift apart |
| PR previews | One URL covers both | A preview's service binding [calls the deployed Worker, not the other Worker's preview](https://developers.cloudflare.com/workers/previews/configuration/) | Needs a staging API |
| Rollback | One step, both together | Two, independent | Two systems |
| Cloudflare cost | Same | Same | Same, plus the other host |
| Drawback | A web-only change redeploys the API | More configuration | Most moving parts |

One Worker wins because a change to an API response and the page that reads it ship, preview and roll back as one. **Split it when** something other than this site needs the API, or web deploys are disrupting API work.

## How the JPL queue works

**A Durable Object does not queue requests by itself.** There is [one instance per ID worldwide](https://developers.cloudflare.com/durable-objects/platform/known-issues/#global-uniqueness), but while it awaits `fetch()`, [other requests can run](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/). Cloudflare calls holding `blockConcurrencyWhile()` across a `fetch()` an anti-pattern (same page). So the object needs a small queue in its code.

| Test **[tested]** | Most JPL requests at once |
| --- | --- |
| 5 simultaneous calls, object with no queue | 5 |
| Refresh of 10 asteroids plus 3 visitor lookups, with a queue | **1** (13 requests in total) |

The queue takes visitors before the schedule. The three visitors arrived mid-refresh and waited 0.8, 1.3 and 1.8 s. The refresh took 6.6 s in total.

Rules for the spec:

- **Work in small steps.** Each cron run refreshes up to 10 of the oldest entries, then stops. Refreshing 70 asteroids takes 7 runs, about an hour. If a run fails, the next one picks up the same entries.
- **Save each result as it arrives.** Queued work is in memory only and is lost if the object restarts.
- **Give each request a timeout,** or one stuck request blocks everyone.
- **Limit the visitor queue.** At 0.5 s each, JPL calls top out near 2 a second **[inferred]**. When the queue is full, return 503 with `Retry-After`. Round locations and cache each location per night.
- **Rate limit the location endpoint.** The [rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) is approximate and counts per Cloudflare location, so it reduces abuse but doesn't replace the queue limit.
- **Write to storage just before each JPL call.** During a deploy or network split, a replaced object can keep running until it [touches storage](https://developers.cloudflare.com/durable-objects/platform/known-issues/#global-uniqueness). This narrows the gap but can't close it, so a rare brief overlap is possible **[inferred]**.
- **Set `locationHint: "wnam"`** on the first call, to place the object in western North America near JPL. It is [best effort, and only the first call counts](https://developers.cloudflare.com/durable-objects/reference/data-location/).

Cloudflare advises [against one object handling all traffic](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/). Here the single queue is the point, and the [soft limit is 1,000 requests a second](https://developers.cloudflare.com/durable-objects/platform/limits/).

### Why not the alternatives

- **Cron alone** can't coordinate with a visitor's request running elsewhere.
- **Queues** can run [one consumer at a time](https://developers.cloudflare.com/queues/configuration/consumer-concurrency/) (`max_concurrency: 1`). But the visitor's request doesn't get the answer back, so you would also need storage and polling **[inferred]**.
- **Durable Object alarms** could replace Cron, but they [stop after 6 failed retries](https://developers.cloudflare.com/durable-objects/api/alarms/) until something sets them again. Cron keeps firing and its schedule is visible in the config.

## Limits

Sources: [Workers](https://developers.cloudflare.com/workers/platform/limits/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/).

| Limit | Free | Paid | This design |
| --- | --- | --- | --- |
| Worker requests | 100,000/day | 10 million/month included | Static files don't count. At 4 API calls a page, about 25,000 page loads a day **[inferred]** |
| CPU per HTTP or cron run | **10 ms** | 30 s default | Waiting on JPL doesn't count. See below |
| External requests per run | **50** | 10,000 | 10 per run. One run for all 70 would break the Free limit |
| Cron wall time | 15 min | 15 min | About 5 s |
| `waitUntil()` after a response | 30 s | 30 s | Not used for refreshes |
| Cron Triggers | 5 per account | 1,000 | 1 |
| Durable Object requests | 100,000/day | 1 million/month included | One per API call that reads data |
| Durable Object active time | 13,000 GB-s/day | 400,000 GB-s/month included | About 4.5 GB-s to refresh all 70 **[inferred]** |
| Object storage | 5 GB total | 5 GB-month included | A few MB |

**CPU is the one Free limit to watch.** Parsing took about 1.5 ms for 10 synthetic objects and 6.5 ms for 70, in Node on a laptop **[tested]**. Production CPUs differ, and Sentry would add to this. The docs also don't settle the Free limit inside a Durable Object: one page says [30 seconds by default](https://developers.cloudflare.com/durable-objects/platform/limits/), then says objects have the same limits as Workers. Design for 10 ms.

**Payload:** 70 objects with 169 hourly points each came to about 345 KB of JSON, or 158 KB gzipped, using made-up positions rounded to 1 km **[tested]**. Real precision and time steps depend on [#151](https://github.com/dan10gc/neo-dashboard/issues/151). Store the parsed version, not JPL's text.

## Cost

| | Monthly |
| --- | --- |
| Free plan, within the limits above | $0 |
| [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/) | $5 minimum, which should cover this design **[inferred]** |

- On Free, going over a daily limit causes errors, not a bill. Limits reset at 00:00 UTC.
- **Move to Paid when** logs show `exceededCpu`, or daily requests pass about half the limit. [Redeploy after upgrading](https://developers.cloudflare.com/workers/platform/limits/#cpu-time), because older versions keep the old CPU limit.
- On Paid, set a [spending limit](https://developers.cloudflare.com/workers/platform/spend-management/). It excludes the $5 fee, and Durable Objects have a separate one.

## Caching and freshness

1. **Stored data:** the object's database, filled by the schedule. Page views read this and don't call JPL.
2. **Browser:** a short `Cache-Control: max-age` on API responses.

Every response should say when its data was fetched from JPL or NASA, not when we answered. If a refresh fails, keep serving the old data with its old time.

**Leave [Workers Cache](https://developers.cloudflare.com/workers/cache/) off for now.** It has two surprises:

- It [bills static file requests](https://developers.cloudflare.com/workers/cache/#pricing) that are otherwise free.
- If the Worker errors, it [serves old responses with no time limit by default](https://developers.cloudflare.com/workers/cache/configuration/), which works against showing honest freshness ([#158](https://github.com/dan10gc/neo-dashboard/issues/158)). Set `stale-if-error` if you turn it on.

## Static assets and routing

Use the default routing: files first, then the Worker. **Don't set `run_worker_first: ["/api/*"]`**, even though it looks right.

| Request | Default routing plus fallback **[tested]** | `run_worker_first: ["/api/*"]` **[tested]** |
| --- | --- | --- |
| `fetch("/api/...")` | Worker | Worker |
| Opening a page URL | `index.html` | `index.html` |
| Missing `/assets/old.js` | **404** | **200 with HTML** |
| Opening an unknown `/api/...` URL in the address bar | 200 with HTML | 404 |

The array form [turns off browser navigation detection](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/#advanced-routing-control). With default routing, the Worker needs a fallback:

- `/api/*` and `/assets/*`: return a 404 with `no-store` when nothing matches.
- Anything else: return `env.ASSETS.fetch(request)`, so crawlers that don't send browser headers still get the page.

This also solves the missing-chunk problem from the Dec 24 research. If [#142](https://github.com/dan10gc/neo-dashboard/issues/142) prerenders pages, recheck these rules.

## Repo and local development

Put the Worker in a new `apps/api`, which also owns the deploy and serves `../web/dist`. This config passed `wrangler deploy --dry-run` and ran locally **[tested]**, apart from the preview values, which are a proposal:

```jsonc
// apps/api/wrangler.jsonc
{
  "name": "neo-monitor-web",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-17",
  "assets": {
    "directory": "../web/dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application"
  },
  "triggers": { "crons": ["*/10 * * * *"] },
  "secrets": { "required": ["NASA_API_KEY"] },
  "durable_objects": {
    "bindings": [{ "name": "JPL_GATEWAY", "class_name": "JplGateway" }]
  },
  "exports": { "JplGateway": { "type": "durable-object", "storage": "sqlite" } },
  "previews": {
    "vars": { "DATA_SOURCE": "fixtures" },
    "durable_objects": {
      "bindings": [{ "name": "JPL_GATEWAY", "class_name": "JplGateway" }]
    }
  }
}
```

- **Dev:** `npm run dev` starts Vite on 5173 and `wrangler dev` on 8787. Vite's `server.proxy` sends `/api` to Wrangler, so the browser sees one origin, as in production.
- **Turborepo:** the API's deploy and preview must run after the web build. Declare that dependency, or a stale `dist` could ship.
- **Cron:** it [doesn't run by itself locally](https://developers.cloudflare.com/workers/configuration/cron-triggers/#test-cron-triggers-locally). Trigger it with `curl localhost:8787/cdn-cgi/local/scheduled` **[tested]**.
- **Vite plugin:** [Cloudflare's plugin](https://developers.cloudflare.com/workers/vite-plugin/) runs both in one process. It changes the web build output and shares its Vite config with Storybook, so I'd leave it out until running two processes is a nuisance.
- **`cf` CLI:** Cloudflare now recommends [`cf`](https://developers.cloudflare.com/cf/) over Wrangler. Wrangler still works and matches the Dec 24 plan, so stay on it for now.

**Local development and previews must use fixtures by default.** Each preview [gets its own Durable Object](https://developers.cloudflare.com/workers/previews/resources/#durable-objects), so each has its own queue, and several could call JPL at once. [Cron doesn't run in previews](https://developers.cloudflare.com/workers/previews/resources/#cron-triggers) either, so without fixtures they would be empty.

## Secrets

- Set the key with `wrangler secret put NASA_API_KEY`. Previews need [their own copy](https://developers.cloudflare.com/workers/previews/configuration/#secrets) if they use it.
- `secrets.required` makes a [deploy fail if the key is missing](https://developers.cloudflare.com/workers/configuration/secrets/). It also kept an undeclared `VITE_` value from the same `.env` out of the Worker **[tested]**.
- Locally, use an untracked `apps/api/.env`. Git already ignores `.env`, but `.wrangler` and `.dev.vars*` need adding.
- `VITE_NASA_API_KEY` is public in today's bundle. Use a new key for the Worker, then remove the old one.
- `VITE_API_URL` is no longer needed.

## Testing

- **Worker and queue:** [`@cloudflare/vitest-plugin`](https://developers.cloudflare.com/workers/testing/vitest-integration/) runs tests in the Workers runtime with local Durable Objects. A "one JPL request at a time" test passed with Vitest 4.1.12 **[tested]**. The plugin needs Vitest 4.1 or later; the repo allows `^4.0.13`.
- **Separate from web tests:** those run in Chromium, these in the Workers runtime. Another reason for `apps/api`.
- **Coverage:** Worker tests need [Istanbul, not V8](https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/).
- **Routing:** calling the Worker directly in Vitest [skips asset routing](https://developers.cloudflare.com/workers/testing/vitest-integration/). Check the routing table above against `wrangler dev`.
- **Only a deploy can prove:** CPU limits, caching and Cron. Check them on `workers.dev` before the DNS cutover.

## Rollback

`wrangler rollback` restores [app and API together](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/). Three limits:

- Stored data doesn't roll back, so add columns instead of renaming or removing them. All of it can be refetched if needed.
- You can't roll back past the deploy that adds, renames or deletes a Durable Object class. **Ship `JplGateway` in an early deploy, before the DNS cutover.**
- An active object can [keep its old code for up to 5 minutes](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/), so consecutive versions must work together.

## When to add each extra piece

| Piece | Add it when |
| --- | --- |
| Workers Paid, $5/month | CPU errors appear, or daily requests pass half the Free limit |
| KV | Reads from far away are slow, or Durable Object requests near 100,000 a day. Store the finished week as one value. Changes can take [60 seconds or more](https://developers.cloudflare.com/kv/concepts/how-kv-works/) to spread |
| Workers Cache | On Paid, when the same responses are requested often enough to matter |
| D1 | You need data shared across features and queried with SQL, such as special events, if [#148](https://github.com/dan10gc/neo-dashboard/issues/148) keeps them |
| R2 | You keep a long history or raw JPL files. An object row holds up to 8 MB, far more than one trajectory |
| Queues | Background jobs outgrow the schedule and no visitor is waiting for the answer |
| Workflows | One refresh becomes several dependent steps that must resume partway |
| Second Durable Object class | Live special events stay. Keep those connections out of the JPL queue |
| Second Worker | Something else needs the API, or it needs its own release schedule |

## Not verified

1. **JPL's exact rule.** I took "one request at a time" from the ticket. Whether it applies per IP address, per app or per user matters, because Workers may share outgoing addresses with other customers **[inferred]**. JPL could then limit us for someone else's traffic.
2. **Whether JPL accepts requests from Cloudflare at all.** Test this first in a throwaway deploy. If it fails, the schedule needs to run somewhere else.
3. The CPU limit inside a Durable Object on the Free plan, and real CPU use in production.
4. How long JPL's observability API takes. It sets how many visitors the queue can serve ([#146](https://github.com/dan10gc/neo-dashboard/issues/146)).
5. How often to refresh trajectories. That is a decision for [#157](https://github.com/dan10gc/neo-dashboard/issues/157).

## Effect on earlier plans

- **Dec 24 web research:** the config moves from `apps/web` to `apps/api`, and Workers Builds' root directory moves with it. The Worker name, DNS plan and cutover stay the same.
- **[#90](https://github.com/dan10gc/neo-dashboard/issues/90):** the command center doesn't need D1 or live connections. Those are only for special events. #90 also puts NASA requests through the Worker out of scope, and the map now requires it.
