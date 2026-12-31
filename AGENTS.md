# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository. `CLAUDE.md` is a symlink to this file. The Worker has its own in `apps/worker`.

## Project Overview

NEO Monitor is a Turborepo monorepo for tracking Near Earth Objects using NASA's NeoWs API. It has two apps: a React 19 web app for visualization, and a Cloudflare Worker that will serve the site and already has its own API. The page doesn't use that API yet, and the live site is still on Render.

**Live Demo**: https://neomonitor.app/

## Development Commands

### Monorepo Commands (from root)

```bash
# Development
npm run dev              # Page (http://localhost:5173) and Worker (8787) together. The page's /api goes to the Worker
npm run dev:web          # Web app only (http://localhost:5173)

# Mock API mode (web only)
cd apps/web && npm run dev:mock

# Building
npm run build            # Build all apps
npm run build:web        # Web app only

# Testing
npm run test             # Run tests across all apps
npm run test:coverage    # Generate coverage report
cd apps/web && npm run test:ui  # Vitest UI
cd apps/web && npx vitest --project=storybook  # Stories only (--project=web for the rest)
npx playwright install chromium # Once per machine: web tests run in Chromium
cd apps/worker && npx vitest run --project=worker # Worker tests, without the web build that --project=routing needs
npm run update-saved -w worker # After a deliberate API change: rewrite the saved API response

# Linting
npm run lint

# Storybook
npm run storybook        # Run Storybook on port 6006
npm run build-storybook  # Build static Storybook
```

## Environment Setup

### Web App (.env)

Required environment variables in `apps/web/.env`:

```env
VITE_NASA_API_KEY=your_nasa_api_key_here          # Get from https://api.nasa.gov/
VITE_PUBLIC_POSTHOG_KEY=your_posthog_key          # PostHog analytics
VITE_PUBLIC_POSTHOG_HOST=https://your-posthog-instance.com
```

Optional for MSW mocking:
```env
VITE_ENABLE_MSW=true     # Enable Mock Service Worker
```

## Architecture

### Monorepo Structure

- **apps/web**: React 19 + Vite SPA with NASA NEO data visualization
- **apps/worker**: Cloudflare Worker that serves the built site and `GET /api/close-approaches`, and gets the data from JPL every hour
- **packages/api-contract**: The API's response as a Zod schema, the types inferred from it, and one saved response, for the Worker and the page. The page may only use `import type` from this package, so Zod stays out of its bundle
- **packages/orbit-math**: The curve through a path's points. The Worker drops points the curve doesn't need, so the page must draw paths with the same `positionAt`
- **packages/typescript-config**: Shared TS configs (base.json, react.json)
- **packages/eslint-config**: Shared ESLint configuration

### Web App Architecture

**Tech Stack**: React 19, Vite 7, Tailwind CSS 4, TanStack Query, Radix UI, React Router 7

**Key Patterns**:

1. **Feature-based organization** (`src/features/`):
   - `dashboard/` - Main dashboard with NEO visualizations
   - `sky-watch/` - Which objects are visible from the user's location, behind the `sky-watch` feature flag. Always on in local development

2. **Data Flow**:
   - `useNeoDataQuery` hook (in `src/hooks/useNeoNasaQuery.ts`) is the primary data fetcher
   - Fetches 7-day forward-looking window of NEO close approaches from NASA API
   - TanStack Query handles caching (5 minutes stale time) and refetches every 30 minutes while the page is visible
   - Data transformation via `src/lib/transformers/` produces multiple derived datasets:
     - Close approaches in date order, for the table and the size vs. speed chart
     - Object data for Sky Watch
     - Counts per day, for the approaches per day chart
     - Alert level and stats for the alert card

3. **Path Aliasing**: Use `@/` prefix for imports (e.g., `@/components/ui/button`)

4. **Testing Strategy**:
   - **100% coverage** on business-critical transformers (`src/lib/transformers/`)
   - Web tests run in headless Chromium through Vitest browser mode, not jsdom
   - Mock Service Worker (MSW) for API mocking (handlers in `src/test/mocks/`)
   - To test a failed chunk, fail its request with MSW: a `vi.mock` factory that throws doesn't work in browser mode
   - Test fixtures in `src/test/fixtures/` with realistic NASA data
   - Run tests with `npm test` or `npm run test:ui` for Vitest UI
   - Every Storybook story also runs as a test, in `npm test` and in CI. A crash or an accessibility problem fails it (`a11y.test: "error"` in `.storybook/preview.tsx`)
   - Stories cover how each state looks. Component and page tests cover behavior
   - The table and both charts are tested by themselves, beside their code. Render them with `renderSection` from `src/test/section.tsx`, not through the page
   - `.storybook/preview.tsx` already gives stories a router, a query client and PostHog. Don't add a second router

5. **Analytics**:
   - PostHog integration for event tracking
   - Type-safe analytics via `trackEvent()` in `src/lib/analytics.ts`
   - Disabled in development mode by default
   - Event types defined in `AnalyticsEvents` type

6. **Units**:
   - One metric/imperial choice changes size and speed on the whole page. Read it with `useUnitSystem`, and format with `formatSize` and `formatSpeed` from `src/lib/units.ts`
   - Data stays in metric until it is shown. Miss distances are always in LD, with AU below them on desktop

### Worker

Read `apps/worker/AGENTS.md` before changing the Worker, its API, the hourly job or how it is deployed.

**Never call JPL from local development, previews or tests.** `npm run dev` uses saved data. Only `--mode production` calls JPL, so never pass it to `cf dev`.

## Important Notes

### NASA API Constraints

- **7-day maximum query range**: The NeoWs Feed API limits queries to 7 days
- **Close approach dates**: API filters by when asteroids approach Earth, not discovery date
- **Rate limiting**: Free API key has rate limits; consider this when refetching

### Testing Philosophy

- Focus on **business-critical** transformation logic (100% coverage)
- Use realistic fixtures from actual NASA API responses
- MSW for integration tests with API mocking
- Component tests via Vitest + React Testing Library

### Turborepo Caching

- Task outputs are cached based on inputs (see `turbo.json`)
- `dev`, `preview`, `storybook` tasks don't cache (persistent)
- Build outputs: `dist/`, `build/`, `coverage/`, `storybook-static/`

### Common Patterns

1. **Adding a new transformer**:
   - Add function to `apps/web/src/lib/transformers/transformers.ts`
   - Write tests in `transformers.test.ts` using fixtures
   - Update `useNeoDataQuery` hook to include new transformation

2. **Adding a new feature module**:
   - Create directory under `apps/web/src/features/[feature-name]/`
   - Include components, hooks, and types within feature folder
   - Import using `@/features/[feature-name]/...`

3. **Adding analytics events**:
   - Define event type in `AnalyticsEvents` type (`src/lib/analytics.ts`)
   - Use `trackEvent('event_name', { properties })` for type safety

## Deployment

**Platform**: Render (see `render.yaml`)

**Web App** (Static Site):
- Build: `npm install && npm run build:web`
- Publish: `apps/web/dist`
- Requires `VITE_NASA_API_KEY` environment variable

**Worker** (Cloudflare, not connected yet, see #181):
- Build: `npm run build`
- Deploy: `npm run deploy` from the root, after the build. It uploads the page and the API together
- Previews: `npm run deploy:preview`, also after the build, which they need for the page
- The first deploy creates the KV storage

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `dan10gc/neo-dashboard`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Pull requests

PRs that change something visible in the web app need before/after screenshots. Read `docs/agents/pull-requests.md` before opening or updating a PR.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root (created when first needed). See `docs/agents/domain.md`.
