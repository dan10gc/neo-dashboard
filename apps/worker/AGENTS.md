# Worker

Rules for `apps/worker`, on top of the root `AGENTS.md`. Paths are relative to this folder unless they start with `apps/` or `packages/`. `CLAUDE.md` is a symlink to this file.

**Tech Stack**: Cloudflare Workers, Hono 5, KV, one Cron Trigger. Config is in `cloudflare.config.ts`. Use the `cf` CLI, not `wrangler`. `cf` bundles with Wrangler, whose build settings are in `wrangler.config.ts`

- **The hourly job** (`src/hourly-job.ts`) gets the two lists from JPL every hour, and only the paths that are missing or not known to be from the orbit in the list. The first run of a UTC day gets every path, the Moon and the Sun. Each request is retried twice
- **When JPL fails**, good data stays. If a list, the Moon or the Sun fails, or the finished week doesn't match the schema, the last saved week stays unchanged and the run fails. If one path fails, its previous path stays if it's from the same week, otherwise it is `null`. The next run tries again
- **The job stops itself after 10 minutes**, because Cloudflare stops it after 15 without saving. It then saves without the remaining paths, or fails if it doesn't have the lists, the Moon and the Sun yet. Pass its `signal` to every JPL request
- **One KV value** (`src/saved-week.ts`) holds the week and the job's own data: the Sun's path, and for each path its orbit ID and its brightest magnitude minus H. Only the week is public. If the value doesn't match its schema, the job fetches everything
- **A path's orbit ID is the one Horizons reports**, not the list's, because Horizons could be behind the list
- **Routes** are in `src/index.ts`. Add new ones above the `/api/*` 404, or they are never reached
- **The API** (`src/api.ts`) only reads the saved week. Visitors never trigger a JPL request
- **JPL allows one request at a time.** Send every request through `requestJpl` (`src/jpl/request.ts`), and never in parallel
- **Only `DATA_SOURCE=jpl` may call JPL**, and only `--mode production`, which `npm run build` passes, sets it. Everything else, including `cf dev` and previews, answers with the saved response, moved to the current week
- **Previews have no KV.** Code that uses `SAVED_WEEK` takes a `JplEnv`, which `usesJpl` (`src/env.ts`) checks for
- **`Env` is generated** from `cloudflare.config.ts` into `.cloudflare/types`, which isn't in git. If types are missing or old, run `npx cf workers types`
- **`cf` and `wrangler` are pinned to exact versions**, because `wrangler.config.ts` is experimental
- **Horizons answers with status 200 even when it finds nothing**, and `301` is the Moon while `301;` is an asteroid. `src/jpl/horizons.ts` checks the name, the numbers and that the points cover the week
- **JPL's list times are TDB**, about 69 seconds ahead of UTC. Convert them with `utcFromTdb` before choosing a day. Horizons already answers in UTC
- **Calculations** (`src/calculations/`) are pure and need 100% coverage, or `npm run test:coverage` fails
- **Static files are served before the Worker runs.** Don't set `runWorkerFirst`: missing script files would return HTML. The Worker returns uncached 404s for unknown `/api/*` and `/assets/*` paths and for methods a route doesn't have, and the page for the rest
- **Unexpected errors in a request** are logged and answered with an uncached JSON 500 (`app.onError`). Cloudflare doesn't count them as Worker exceptions, so alerts need Sentry or the 500 rate. The hourly job's failures still count
- **`noindex` on `workers.dev`** is set in two places: `apps/web/public/_headers` for static files, and `src/index.ts` for the Worker's own responses
- **Lint bans what breaks in a Worker**: promises that nothing waits for (await them or pass them to `waitUntil`; `void` isn't enough), `let` at the top of a module, because requests share it, `Math.random`, and imports from React or the page. The rules are in `packages/eslint-config/worker.js`

## Tests

- `--project=worker` runs in the Workers runtime with local KV. JPL is faked with its saved responses (`test/fixtures/jpl/`, where the paths are stored as rows and `test/fake-horizons.ts` turns them back into Horizons' text), and nothing can reach the network
- `--project=routing` sends requests to `cf dev`, on its own port, serving `apps/web/dist`. `npm test` from the repo root builds the web app first
- The API test compares its response with `packages/api-contract/saved/close-approaches.json`, which the page tests use. If they differ, it fails
