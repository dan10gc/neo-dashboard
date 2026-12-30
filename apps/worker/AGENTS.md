# Worker

Rules for `apps/worker`, on top of the root `AGENTS.md`. Paths are relative to this folder unless they start with `apps/` or `packages/`. `CLAUDE.md` is a symlink to this file.

**Tech Stack**: Cloudflare Workers, Hono 5, KV, one Cron Trigger. Config is in `wrangler.jsonc`

- **The hourly job** (`src/hourly-job.ts`) gets two lists from JPL, builds the week and saves it as one KV value. If either list still fails after two retries, or the finished week doesn't match the schema in `packages/api-contract`, the last saved week stays unchanged and the run fails
- **Routes** are in `src/index.ts`. Add new ones above the `/api/*` 404, or they are never reached
- **The API** (`src/api.ts`) only reads what is saved, and returns it without parsing it. Visitors never trigger a JPL request
- **JPL allows one request at a time.** Send every request through `requestJpl` (`src/jpl/request.ts`), and never in parallel
- **Only `DATA_SOURCE=jpl`, the deployed setting, may call JPL.** Everything else answers with the saved response, moved to the current week
- **JPL's times are TDB**, about 69 seconds ahead of UTC. Convert them with `utcFromTdb` before choosing a day
- **Calculations** (`src/calculations/`) are pure and need 100% coverage, or `npm run test:coverage` fails
- **Static files are served before the Worker runs.** Don't set `run_worker_first`: missing script files would return HTML. The Worker returns uncached 404s for unknown `/api/*` and `/assets/*` paths and for methods a route doesn't have, and the page for the rest
- **Unexpected errors in a request** are logged and answered with an uncached JSON 500 (`app.onError`). Cloudflare doesn't count them as Worker exceptions, so alerts need Sentry or the 500 rate. The hourly job's failures still count
- **`noindex` on `workers.dev`** is set in two places: `apps/web/public/_headers` for static files, and `src/index.ts` for the Worker's own responses

## Tests

- `--project=worker` runs in the Workers runtime with local KV. JPL is faked with its saved responses (`test/fixtures/jpl/`), and nothing can reach the network
- `--project=routing` sends requests to a locally running Worker that serves `apps/web/dist`. `npm test` from the repo root builds the web app first
- The API test compares its response with `packages/api-contract/saved/close-approaches.json`, which page tests will use. If they differ, it fails
