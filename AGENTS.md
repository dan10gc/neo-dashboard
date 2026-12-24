# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository. `CLAUDE.md` is a symlink to this file.

## Project Overview

NEO Monitor is a Turborepo monorepo for tracking Near Earth Objects using NASA's NeoWs API. It consists of a React 19 web app for visualization and an Express API server for backend services including special events management via Server-Sent Events (SSE).

**Live Demo**: https://neomonitor.app/

## Development Commands

### Monorepo Commands (from root)

```bash
# Development
npm run dev              # Run all apps in dev mode
npm run dev:web          # Web app only (http://localhost:5173)
npm run dev:server       # Server only (http://localhost:3001)

# Mock API mode (web only)
cd apps/web && npm run dev:mock

# Building
npm run build            # Build all apps
npm run build:web        # Web app only
npm run build:server     # Server only

# Testing
npm run test             # Run tests across all apps
npm run test:coverage    # Generate coverage report
cd apps/web && npm run test:ui  # Vitest UI
npx playwright install chromium # Once per machine: web tests run in Chromium

# Linting
npm run lint

# Storybook
npm run storybook        # Run Storybook on port 6006
npm run build-storybook  # Build static Storybook
```

### Server-Specific Commands

```bash
cd apps/server

# Database operations (Drizzle ORM)
npm run db:generate      # Generate migrations from schema
npm run db:migrate       # Run migrations
npm run db:push          # Push schema to database
npm run db:push:force    # Force push schema (use with caution)
npm run db:studio        # Open Drizzle Studio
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

### Server App (.env)

Required environment variables in `apps/server/.env`:

```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://...                      # PostgreSQL connection string
GITHUB_TOKEN=your_github_token                     # For fetching events from GitHub
SENTRY_DSN=your-sentry-dsn                         # Error monitoring
SENTRY_ENVIRONMENT=development
POSTHOG_API_KEY=your_posthog_key                   # Server-side analytics
```

## Architecture

### Monorepo Structure

- **apps/web**: React 19 + Vite SPA with NASA NEO data visualization
- **apps/server**: Express 5 API with PostgreSQL (Drizzle ORM), SSE for real-time events
- **packages/shared**: Shared TypeScript types between web and server
- **packages/typescript-config**: Shared TS configs (base.json, react.json, node.json)
- **packages/eslint-config**: Shared ESLint configuration

### Web App Architecture

**Tech Stack**: React 19, Vite 7, Tailwind CSS 4, TanStack Query, Radix UI, React Router 7

**Key Patterns**:

1. **Feature-based organization** (`src/features/`):
   - `dashboard/` - Main dashboard with NEO visualizations
   - `sky-watch/` - Which objects are visible from the user's location, behind the `sky-watch` feature flag. Always on in local development (`.env.development`)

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
   - Mock Service Worker (MSW) for API mocking, including SSE (handlers in `src/test/mocks/`)
   - To test a failed chunk, fail its request with MSW: a `vi.mock` factory that throws doesn't work in browser mode
   - Test fixtures in `src/test/fixtures/` with realistic NASA data
   - Run tests with `npm test` or `npm run test:ui` for Vitest UI
   - Storybook integration for component testing (temporarily disabled)

5. **Analytics**:
   - PostHog integration for event tracking
   - Type-safe analytics via `trackEvent()` in `src/lib/analytics.ts`
   - Disabled in development mode by default
   - Event types defined in `AnalyticsEvents` type

6. **Units**:
   - One metric/imperial choice changes size and speed on the whole page. Read it with `useUnitSystem`, and format with `formatSize` and `formatSpeed` from `src/lib/units.ts`
   - Data stays in metric until it is shown. Miss distances are always in LD, with AU below them on desktop

### Server App Architecture

**Tech Stack**: Express 5, PostgreSQL, Drizzle ORM, Sentry monitoring

**Key Features**:

1. **Database Schema** (`src/db/schema.ts`):
   - `special_events` table for tracking significant space events
   - Uses Drizzle ORM with TypeScript types
   - Migrations managed via drizzle-kit

2. **Real-time Events**:
   - Server-Sent Events (SSE) via `src/services/sse-manager.js`
   - Special events streamed to connected web clients
   - Event sources include GitHub, automated systems, and admin API

3. **API Routes**:
   - `/health` - Health check with SSE client stats
   - `/api/status` - API status and version
   - `/api/events` - Public events endpoints (SSE connection)
   - `/api/admin/events` - Admin endpoints for event management

4. **Error Monitoring**: Sentry integration with performance profiling

### Shared Package

Located in `packages/shared/src/`, exports shared TypeScript types:
- Special events types and metadata
- Used by both web and server apps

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

4. **Database changes**:
   - Update schema in `apps/server/src/db/schema.ts`
   - Run `npm run db:generate` to create migration
   - Run `npm run db:push` to apply (or `db:push:force` for development)

## Deployment

**Platform**: Render (see `render.yaml`)

**Web App** (Static Site):
- Build: `npm install && npm run build:web`
- Publish: `apps/web/dist`
- Requires `VITE_NASA_API_KEY` environment variable

**Server** (Web Service):
- Build: `npm install && npm run build:server`
- Start: `npm run start --filter=server`
- Requires database URL and other server environment variables

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `dan10gc/neo-dashboard`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Pull requests

PRs that change something visible in the web app need before/after screenshots. Read `docs/agents/pull-requests.md` before opening or updating a PR.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root (created when first needed). See `docs/agents/domain.md`.
