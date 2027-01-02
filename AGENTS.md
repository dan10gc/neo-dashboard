# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository. `CLAUDE.md` is a symlink to this file. The Worker has its own in `apps/worker`.

## Project Overview

NEO Monitor is a Turborepo monorepo that shows the asteroids passing Earth this week, using data from NASA's Jet Propulsion Laboratory (JPL). It has two apps: a React 19 web app, and a Cloudflare Worker that serves it and the API it reads. The live site is still an older version on Render, which no longer deploys.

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
cd apps/web && npm run test:watch  # Reruns tests as you edit. `npm test` runs them once
cd apps/web && npm run test:ui  # Vitest UI
cd apps/web && npx vitest --project=storybook  # Stories only (--project=web for the rest)
npx playwright install chromium # Once per machine: web tests run in Chromium
cd apps/worker && npx vitest run --project=worker # Worker tests, without the web build that --project=routing needs
npm run update-saved -w worker # After a deliberate API change: rewrite the saved API response

# Before you push
npm run check            # Lint, types and tests in every workspace. Skips what hasn't changed since it last passed

# Linting and types
npm run check:static     # Both, without tests. CI runs this
npm run lint
npm run typecheck        # Every workspace. Generates the Worker's `Env` type first

# Storybook
npm run storybook        # Run Storybook on port 6006
npm run build-storybook  # Build static Storybook
```

## Environment Setup

### Web App (.env)

Required environment variables in `apps/web/.env`:

```env
VITE_PUBLIC_POSTHOG_KEY=your_posthog_key          # PostHog analytics
VITE_PUBLIC_POSTHOG_HOST=https://your-posthog-instance.com
```

Optional for MSW mocking:
```env
VITE_ENABLE_MSW=true     # Enable Mock Service Worker
```

## Architecture

### Monorepo Structure

- **apps/web**: React 19 + Vite SPA. The page at `/` is the command center
- **apps/worker**: Cloudflare Worker that serves the built site and `GET /api/close-approaches`, and gets the data from JPL every hour
- **packages/api-contract**: The API's response as a Zod schema, the types inferred from it, and one saved response, for the Worker and the page. The page may only use `import type` from this package, so Zod stays out of its bundle. `example-week` moves the saved response to the current week, for `npm run dev` and `dev:mock`. In the web app, only `src/test/mocks/dev.ts` may import that one
- **packages/orbit-math**: The curve through a path's points. The Worker drops points the curve doesn't need, so the page must draw paths with the same `positionAt`
- **packages/typescript-config**: Shared TS configs (base.json, react.json)
- **packages/eslint-config**: The ESLint rules, as configs to combine: `base` for all TypeScript, `zod`, `react`, `query`, `worker`, `shared` for packages that both apps use, and `test`, which goes last. Each workspace picks its own in `eslint.config.js`. Add a rule or plugin here, not in a workspace, unless only that workspace needs it

### Web App Architecture

**Tech Stack**: React 19, Vite 7, Tailwind CSS 4, TanStack Query, Radix UI, React Router 7

**Key Patterns**:

1. **Feature-based organization** (`src/features/`):
   - `command-center/` - The page at `/`: header, alert, timeline, footer, and the All passes, About and asteroid details panels. It fills one screen and doesn't scroll (`docs/adr/0006`). Its desktop layout starts at 1100px: Tailwind's `wide:`, or `WIDE_QUERY` in code. `sideways:` (`SIDEWAYS_QUERY`) is a phone held sideways, and `tiny:` is a window so short that the page scrolls. Panels open in `Panel`, a drawer on desktop and a sheet below that. `usePanel` keeps the open one in the history, so Back closes it, or returns to the list from an asteroid picked there. True scale is a step of its own, so Back returns to the compressed view. On phones its sheet shrinks to `TrueScaleBar`. An open asteroid is also in the address (`/?asteroid=2026-YP`). Anyone can write a link, so only show its text or put it in a URL after `parseDesignation` in `src/lib/asteroid-link.ts` has checked it
   - `command-center/scene/` - The 3D scene, on Canvas 2D. The page only renders `SceneArea`, with what `describeScene` returns, the timeline, the selected asteroid, how much a panel covers, `turnRequest`, a number that turns the scene to that asteroid again when it changes, and `isTrueScale`, which shows only that asteroid at true scale. `onSelect` gives it one designation: the scene resolves taps and asks "Which one?" itself. The scene keeps its own camera, so moving it never renders React. `camera-motion.ts` owns it, and decides what stops what: drags, the view buttons, the turn to an asteroid, the change to true scale and the automatic rotation. `scale-change.ts` keeps how far that change is, and which zoom goes with it. True scale is the same `buildFrame` with a scene from `traceTrueScale`: one asteroid, another `scale`, and a center that moves to the asteroid while zooming in. `use-scene-gestures.ts` only finds drags, pinches, scrolls and taps, and `use-scene-canvas.ts` only decides when to draw. The whole scene fits beside its controls, which it measures. On a phone held sideways it goes between them (`fit-between.ts`). `scale.ts`, `scale-change.ts`, `trace-path.ts`, `earth.ts`, `camera.ts`, `face-asteroid.ts`, `find-markers-near.ts`, `fit-between.ts`, `glide.ts`, `place-labels.ts` and `build-frame.ts` calculate without a canvas and have 100% coverage. Only `draw-frame.ts` draws. Calculate a position in km first, then scale it (`docs/adr/0007`)
   - `command-center/timeline/` - Plays the week, or moves to any hour. `create-timeline.ts` owns the time shown, and decides what stops Play. Like the camera, it isn't React state: the scene and the slider's handle read `getTime` on every frame, and components read `getView`, which changes once per hour shown. Keep times as timestamps, not minutes since the week's start, so a new week can't shift them. The timeline's live region reads out every time that is announced, also for the details. Its `aria-live` keeps it readable while a sheet hides the rest of the page
   - `dashboard/` - The table and both charts. Not on the page now, but kept with their tests and stories
   - `sky-watch/` - Which objects are visible from the user's location. Not on the page until the second release

2. **Data Flow**:
   - `useCloseApproachesQuery` (in `src/hooks/`) gets the week from our own `GET /api/close-approaches`. The page calls nothing else for data
   - `useWeek` (in `command-center/hooks/`) decides what the page shows: the week, its age, an earlier week's dates, or "Asteroid data isn't available". Use its `week`, which is empty once the saved week has ended, not the query's data. The age rules are in `src/lib/data-status.ts`
   - TanStack Query handles caching (5 minutes stale time) and refetches every 30 minutes while the page is visible
   - The API sends facts. `assessCloseApproaches` in `src/lib/transformers/` works out the alert level and stats, `describePath` puts an asteroid's path into words, and `describeScene` chooses what the scene draws
   - `transformers.ts` still reads the old NeoWs format, for the table, charts and Sky Watch only. Don't use it for the page

3. **Path Aliasing**: Use `@/` prefix for imports (e.g., `@/components/ui/button`)

4. **Testing Strategy**:
   - **100% coverage** on business-critical transformers (`src/lib/transformers/`)
   - Web tests run in headless Chromium through Vitest browser mode, not jsdom
   - Render with `vitest-browser-react`, and await it. Find elements with locators (`page.getByRole`), not Testing Library. Names and texts have to match in full, unless you pass a regular expression
   - Check elements with `await expect.element(locator)` and other values with `await expect.poll(() => value)`. Both retry until they pass. A locator always exists, so use `.query()` to ask whether its element does
   - Click and type with `userEvent` from `vitest/browser`, which sends real input. `fire` in `src/test/events.ts` sends one event to an element, for exact pointers and timing. `act`, beside it, is for changes that aren't the visitor's, such as moving the clock
   - `src/test/locators.ts` has `find` and `findAll`, which wait for elements, and `box`, which measures one
   - Mock Service Worker (MSW) for API mocking (handlers in `src/test/mocks/`)
   - To check what the scene drew, spy on `draw-frame` with `vi.mock(path, { spy: true })` and read the last `Frame`, as in `command-center-scene.test.tsx`. The scene turns by itself, so pause it before comparing places. No screenshot comparisons
   - To test a failed chunk, fail its request with MSW: a `vi.mock` factory that throws doesn't work in browser mode
   - Page tests render the whole app with `renderApp`, on desktop and phone. They use `savedWeek`, the API response that the Worker's tests produce, so change it with `update-saved` and never by hand
   - `renderApp` sets the clock to the saved week's first day. Pass another time as its second argument. Without a set clock, the page says the saved week has ended
   - Run tests with `npm test` or `npm run test:ui` for Vitest UI
   - Every Storybook story also runs as a test, in `npm test` and in CI. A crash or an accessibility problem fails it (`a11y.test: "error"` in `.storybook/preview.tsx`)
   - Stories cover how each state looks. Component and page tests cover behavior
   - The table, both charts and Sky Watch are tested by themselves, beside their code. Render the table and charts with `renderSection` from `src/test/section.tsx`, not through the page
   - `.storybook/preview.tsx` already gives stories a router, a query client and PostHog. Don't add a second router

5. **Analytics**:
   - PostHog integration for event tracking
   - Type-safe analytics via `trackEvent()` in `src/lib/analytics.ts`
   - Disabled in development mode by default
   - Event types defined in `AnalyticsEvents` type

6. **Units**:
   - One metric/imperial choice changes size and speed on the whole page. Read it with `useUnitSystem`, and format with `formatSize`, `formatSizeRange` and `formatSpeed` from `src/lib/units.ts`
   - Data stays in metric until it is shown. Miss distances are always in LD, with AU as the smaller second value

### Worker

Read `apps/worker/AGENTS.md` before changing the Worker, its API, the hourly job or how it is deployed.

**Never call JPL from local development, previews or tests.** `npm run dev` uses saved data. Only `--mode production` calls JPL, so never pass it to `cf dev`.

## Important Notes

### Testing Philosophy

- Focus on **business-critical** transformation logic (100% coverage)
- Use saved API and JPL responses, not made-up ones
- MSW for integration tests with API mocking
- Component tests via Vitest browser mode + `vitest-browser-react`

### Turborepo Caching

- Task outputs are cached based on inputs (see `turbo.json`)
- `dev`, `preview`, `storybook` tasks don't cache (persistent)
- Build outputs: `dist/`, `build/`, `coverage/`, `storybook-static/`

### Common Patterns

1. **Adding a new transformer**:
   - Add a function that reads `CloseApproaches` to `apps/web/src/lib/transformers/`, in its own file
   - Write tests beside it with `savedWeek`
   - Call it where the page needs it, with the data from `useCloseApproachesQuery`

2. **Adding a new feature module**:
   - Create directory under `apps/web/src/features/[feature-name]/`
   - Include components, hooks, and types within feature folder
   - Import using `@/features/[feature-name]/...`

3. **Adding analytics events**:
   - Define event type in `AnalyticsEvents` type (`src/lib/analytics.ts`)
   - Use `trackEvent('event_name', { properties })` for type safety

## Deployment

**Render** (see `render.yaml`) still serves neomonitor.app from an older version, and no longer deploys. Leave `render.yaml` alone until Render is shut down (#202).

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

### Storybook commands

Run every `npx storybook` command below from `apps/web`, where Storybook is installed. They don't work from the root.

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. To test stories in the CLI run:
   ```sh
   npx storybook tools test run [files...]   # every story, or these story files
   npx storybook tools test run --changed    # the stories your changes affect
   ```
4. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

<!-- END:storybook-skills -->
