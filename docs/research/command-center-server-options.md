# Options for the Express server and special events

Research for [#148](https://github.com/dan10gc/neo-dashboard/issues/148). Checked 2026-12-26 against commit `323c4ac`, the live site and vendor docs. The decision belongs to [#157](https://github.com/dan10gc/neo-dashboard/issues/157).

**[checked]** = seen in the code, on the live site or in the linked source. **[inferred]** = my reasoning. No Render, Cloudflare, database or PostHog account was opened. Line counts include comments and blank lines.

## Summary

**Recommendation: remove Express, Postgres and the live feed. Don't port them.** If you still want to announce a comet or interstellar object, keep those announcements in a small JSON file in the repo.

- **Visitors lose nothing they have today.** The API host has no server behind it, so the banner can't load.
- **Nothing creates events automatically.** The only way in is an admin API that you call by hand.
- **The server does nothing else.** Asteroid data, alert levels and Sky Watch don't use it.
- **A live connection is a poor fit.** Comets are announced days or weeks ahead, so an instant push adds little **[inferred]**.

| Option | Monthly cost | Work | Visitors get | Main risk |
| --- | --- | --- | --- | --- |
| A. Keep on Render | About $13.30, or $6.30 with a sleeping server | Small in code, plus account work | The banner back | Pays to run a feed that nobody feeds |
| B. Move to Cloudflare | $0 within free limits, otherwise from $5 | Large | The banner back | Most work, for the least-used feature |
| C. Remove | $0 | Medium, mostly deleting | No banner, same as now | Rebuilding if you want live push later |
| **D. Remove, and use an events file** | $0 | C plus a small addition | The banner, updated on deploy | Someone still has to write the events |

The new command center API is a separate need. None of these options provides it.

## What is there now

### Who creates events

Only a person calling the admin API **[checked]**.

- The only database insert is `createEvent` in `apps/server/src/db/queries/special-events.ts:47`. Outside tests, its only caller is `POST /api/admin/events` (`routes/admin/events.ts:51`).
- The server has no scheduled job, importer, webhook, seed script or admin page. `.github/workflows/` has only CI and a manual Lighthouse run.
- GitHub is used only for sign-in. The caller sends a GitHub token, and the server checks that it belongs to one allowed user (`middleware/auth.ts`).
- `AGENTS.md` says events come from "GitHub, automated systems, and admin API", and that `GITHUB_TOKEN` is for "fetching events from GitHub". No code does either.

I can't tell whether anyone ever created an event, or whether the database still exists.

### The feed has gaps even when it runs

All **[checked]** by reading the code:

- **Two different event shapes.** The web app has its own `SpecialEvent` type (`apps/web/src/types/special-events.ts`) and doesn't use `packages/shared`. The web type requires `isPotentiallyHazardous` and allows `diameter`. The server's table, mapper and shared type have neither, so the real API never triggers the banner's PHA style or shows a diameter.
- **Different categories.** The shared type allows comets and interstellar objects. The web type also allows meteor showers, unusual asteroids and missions.
- **Events never expire.** A past event shows "Past Event" until someone turns it off.
- **Turning an event off doesn't hide it in open tabs.** The `event:update` handler replaces the event but doesn't check `isActive`.
- **Admin input isn't validated.** The check is commented out (`routes/admin/events.ts:21`).

Unused code: `routes/events-stream.ts` (39 lines) is never imported, and `posthog-node` is never used.

### Why the API returns 404

The live bundle calls `https://neo-dashboard-server.onrender.com`. `/health`, `/api/events/active` and `/api/events/stream` all return 404 with `x-render-routing: no-server` **[checked]**.

- **It isn't our app answering.** Express has a `/health` route and returns JSON for unknown routes (`src/index.ts`). This is a plain text `Not Found`.
- **A made-up hostname gets the same answer.** `surely-not-a-service-zz91.onrender.com` returned the same status, header and body. So did `neo-monitor-api.onrender.com`, the name in `render.yaml`.
- **It is probably not just asleep.** Render's free services wake on a request, in about a minute ([docs](https://render.com/docs/free)). This one answered 404 at once, on both Dec 24 (earlier local research) and Dec 26.
- **It is probably not suspended.** Users report a 503 saying "This service has been suspended by its owner" ([forum](https://community.render.com/t/getting-503-this-service-has-been-suspended-by-its-owner-without-suspending-the-service/450)). That is a user report, seen only in search results.

**Most likely [inferred]:** the service was deleted, or that hostname no longer belongs to it. Render also returns 404 when an owner turns off a service's `onrender.com` address ([docs](https://render.com/docs/custom-domains)), but that needs a custom domain. I found no Render page that explains the `no-server` header. Only the Render dashboard can settle it.

If the database was on Render's free plan, it is probably gone too **[inferred]**. Free databases expire after 30 days and are deleted 14 days later ([docs](https://render.com/docs/free)). The server code dates from November 2025.

### What visitors see

I loaded `https://neomonitor.app` in Chromium for 45 seconds with PostHog blocked **[checked]**.

- The page looks normal. Asteroid data loaded, status said LIVE, and there was no banner or error message.
- The browser console fills with CORS errors, because Render's 404 has no CORS headers.
- The stream failed once. `/api/events/active` was then requested 8 times in 41 seconds. From the code, retries settle at two requests about every minute, for as long as the dashboard is open (`useSpecialEventsSSE.ts:19-20`).

### Restarting the server may not be enough

- **CORS may block it.** The server allows exactly one origin, `CLIENT_URL` (`src/index.ts:18`). The local Dec 24 research recorded a redirect from the apex to `www`. Today `www` redirects to `https://neomonitor.app` **[checked]**. If `CLIENT_URL` is still the `www` address, browsers will reject the API. I couldn't see its value.
- **`render.yaml` can't start it.** It sets only `NODE_ENV` and `PORT`. The server also stops at startup without `CLIENT_URL`, `DATABASE_URL` and `GITHUB_ALLOWED_USER` (`src/config.ts:49-56`). `.env.example` lists none of those three.

## What depends on it

### Goes away with the server

| Part | Lines |
| --- | --- |
| `apps/server` source, excluding tests | 1,063, plus 13 of Drizzle config |
| `apps/server` tests: 17 cases in 3 files, plus setup | 660 |
| `packages/shared`, used only by the server | 101 |

It also removes 12 runtime packages, including Express, `pg`, Drizzle, Octokit, two Sentry packages and Pino. The web app doesn't use Sentry, so this ends Sentry in the repo.

`packages/shared` could instead be kept and refilled with the new API's response types.

### Web app: files only for special events

| File, under `apps/web/src` | Lines | Needs the server? |
| --- | --- | --- |
| `hooks/useSpecialEventsSSE.ts` | 219 | Yes |
| `hooks/useSpecialEventsSSE.test.tsx` | 308 | Yes |
| `features/dashboard/dashboard-events-fallback.test.tsx` | 210 | Yes |
| `test/mocks/event-stream.ts` | 46 | Yes |
| `special-event-banner.tsx` | 358 | No, takes an event as a prop |
| `special-event-banner.stories.tsx` (12 stories) | 351 | No |
| `features/dashboard/dashboard.test.tsx` | 89 | Tests the banner through the stream |
| `test/fixtures/specialEvents.ts` | 105 | No |
| `types/special-events.ts` | 122 | No |

That is 783 lines tied to the live connection and 1,025 for the banner.

### Web app: files to edit

- `features/dashboard/dashboard.tsx`: the hook, the query, the dismissed events and the banner.
- `test/dashboard.tsx`: `setupDashboardTests` mocks the events API for 16 test files. Changing it here covers most of them.
- Tests that check events directly: `app-appearance`, `app-header`, `dashboard-sections` and `routes/dashboard-dates`.
- `lib/analytics.ts` and its test: `special_event_expanded` and `special_event_dismissed`. Check PostHog for saved charts that use them.
- `scripts/pr-screenshots/scenario.mjs`: the `event-banner` scenario and the fake `EventSource`.
- `VITE_API_URL`: only the events hook reads it.

### Repo setup and docs

- `.github/workflows/ci.yml` (server coverage upload), `codecov.yml` (server flag), `.github/dependabot.yml` (server group)
- Root `package.json` (`dev:server`, `build:server`), `package-lock.json`, `render.yaml`
- `AGENTS.md`, `README.md`, `docs/agents/pull-requests.md`, and one line in `docs/design/DECISIONS.md`

ADR-0004 doesn't need the feed. It already says LIVE describes the NASA data, not the events connection.

## The options

### A. Keep Express and Postgres on Render

**Cost** ([Render pricing](https://render.com/pricing)):

| Setup | Per month |
| --- | --- |
| Smallest always-on server ($7), smallest paid Postgres ($6) and 1 GB storage ($0.30) | About $13.30 |
| Free server, paid Postgres | About $6.30 |
| Both free | $0, but the database stops working after 30 days and is deleted 14 days later |

A free server sleeps after 15 minutes without traffic, then takes about a minute to wake ([docs](https://render.com/docs/free)).

**Work:** find or recreate the service and database, set the missing variables, run the migration, fix CORS, then line up the two event types.

**For:** the least new code. One always-on process can also keep a simple queue for JPL's one-request-at-a-time rule, so a new API could live here without Postgres for $7.

**Against:** it costs the most. If the web app moves to Cloudflare, you run two hosts and keep CORS.

### B. Move them to Cloudflare

**Cost:** $0 within the free plan. The paid plan starts at $5 a month per account ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)).

| Piece | Free allowance | Fit |
| --- | --- | --- |
| Worker | 100,000 requests a day, 10 ms CPU each | CPU use with Drizzle and Sentry is unmeasured |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read a day, 5 GB | Plenty |
| [Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) | 13,000 GB-s a day | **Tight with SSE** |

**SSE is the expensive part.** An object can't sleep while a request is open or a timer is set ([lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/)). The current design has both: open streams and a 30-second heartbeat. One visitor connected all day would use 86,400 s x 0.128 GB = about 11,059 GB-s, or 85% of the free allowance **[inferred from their formula]**. That leaves little for a second Durable Object, such as a JPL queue. On the paid plan it is about 332,000 GB-s a month, within the 400,000 included.

Cheaper ways to do it are WebSockets that can hibernate, or a plain request every so often. Both change the web hook.

**Work:**

- Express can run on Workers with `nodejs_compat` ([tutorial](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/)), so moving to Hono is a choice, not a requirement. [#90](https://github.com/dan10gc/neo-dashboard/issues/90) only lists Hono.
- D1 is SQLite. `db/schema.ts` (62 lines) uses Postgres types for IDs, dates, numbers and JSON, so it must be rewritten, along with the driver and probably the mapper (40).
- `sse-manager.ts` (108) keeps connections in memory, so it becomes a Durable Object.
- `config.ts` (68), `index.ts` (84), `instrument.ts` (56) and `utils/logger.ts` (146) need Worker versions. The Sentry profiling package is a Node add-on **[inferred: won't run on Workers]**.
- Connecting to Postgres through Hyperdrive avoids the D1 rewrite and is on the free plan, but you still pay for a Postgres host.

**For:** one host, no CORS, no monthly bill at this size.
**Against:** most of the work goes into live push, which has no source of events.

### C. Remove everything

**Work:** delete the files above, edit the shared test setup and four or so tests, and clean up CI and docs. About 1,840 lines go from the server and shared package, and up to 1,808 from the web app.

**Visitors lose:** nothing they have today. They lose the chance of a banner for comets and interstellar objects, and updates that arrive without a reload.

**Risks:** low.

- If the database still exists, its events are lost unless you export them first.
- Bringing back live push means building it again. Git keeps the old code.

### D. Remove the server, keep announcements in a file

Four cheaper sources for the banner:

| Source | Verdict |
| --- | --- |
| **JSON file in the repo** | **Best fit.** Reviewed in a PR, typed, tested, and free to serve. Going live takes a deploy |
| One value in Cloudflare KV | Changes without a deploy. Adds a service and an unreviewed way to edit. Use it only if a deploy is too slow |
| Built by a scheduled job | No confirmed source. It needs a feed of notable comets and rules for what counts. The free plan allows [5 Cron Triggers](https://developers.cloudflare.com/workers/platform/limits/) |
| Worked out from this week's passes | A different feature. The feed covers asteroids, so it can't announce comets or interstellar objects, and the alert card already shows the closest PHA |

For the JSON file:

- Give each event a start and end date, so it disappears by itself.
- Use one event type, with only the fields the banner shows.
- Replace the 219-line hook with a filter on dates. The banner component and its stories stay.
- The file can be bundled with the app, or returned by the new API so open tabs pick it up on the next refresh.

Editing is easier than today, when you must send a hand-written request with a GitHub token.

## Recommendation

1. **Remove Express, Postgres, the live connection and `VITE_API_URL`.** This can ship before the command center, because it also stops the failed requests on the live site.
2. **Leave special events out of the first version** unless you have one to announce. If you do, use the JSON file.
3. **Keep the banner component only if you plan to use the JSON file.** Otherwise delete it too.
4. **Build the command center API fresh** on whatever [#157](https://github.com/dan10gc/neo-dashboard/issues/157) picks. The useful parts of the old server are small, and nothing about them needs Express or Postgres.

**What would change this:** a real automated source of events, news where minutes matter, or several people editing events.

**Before removing anything:** check in Render whether the service and database exist, export any events, and turn off anything still being billed.

## Questions for you

1. Do you want to announce comets and interstellar objects at all? If yes, who will write them?
2. Does the Render database exist, and does it hold events worth keeping?
3. If the banner goes, should the web app get Sentry or another error tracker? Today only the server has one.

## Not verified

- Why the Render service is gone, its plan, `CLIENT_URL`, and whether anything is still being billed.
- Whether any special event was ever published, or anyone used the banner.
- CPU time for the current code on Workers. Nothing was deployed or run there.
- Whether an official source could feed a scheduled job. I made no requests to JPL.
