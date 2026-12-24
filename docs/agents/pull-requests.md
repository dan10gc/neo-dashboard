# Pull requests

The `pr` skill gives the shape of a PR body. This file adds this repo's rules for its Evidence section.

## When screenshots are required

A PR that changes anything a user can see in the web app needs before/after screenshots. That includes wording, loading and error states. Other PRs use test output as evidence. If a visible state can't be captured, say why in the PR.

## What to capture

- **Before** is the PR's base: the layer below in a stack, otherwise the merge base with `main`. **After** is the PR's head. Give both commit SHAs under Evidence.
- **States:** the default view of each affected page, plus the states that the acceptance criteria name or the diff changes. Sky Watch is off by default in production, but on in the dev server.
- **Sizes:** 1280 × 900, and 390 × 844 at 2x. Show the first screen. Add a full-page or cropped image when the change is further down.

## When, and by whom

The session that built the change takes the screenshots, after review fixes and any rebase, just before opening the PR. Retake the affected images when a later commit, or a change in a lower layer, alters what they show.

Dan checks the result by eye before the PR is marked ready.

## How to capture

`apps/web/scripts/pr-screenshots/scenario.mjs` prints a browser script that sets the clock to Dec 21, 2026, answers the app's requests from the test fixtures, blocks PostHog and hides the TanStack devtools button. Use it with the normal dev server. (`npm run dev:mock` shows 5 objects from January 2024.)

| Scenario | Shows |
|---|---|
| `week` | 40 objects, 3 of them PHAs. 6 have already passed |
| `no-phas` | The same week with no PHAs |
| `no-data` | The "No Data Available" screen, which appears when the browser is offline |
| `failed-request` | The full-page error |
| `failed-refresh` | The refresh notice, over data from 10 minutes ago |
| `delayed-data` | Data that is 3 hours old, with no error |
| `loading` | The loading placeholders |
| `event-banner` | A special event for a PHA |
| `failed-section` | "This section couldn't load". Needs the extra command below |

1. Check out the base in a separate worktree, and serve it and your branch on different ports: `cd apps/web && npx vite --port <port> --strictPort`. `apps/web/.env.development` turns Sky Watch on. For a base without that file, start the server with `VITE_FEATURE_SKY_WATCH=true`. To turn it off, use `VITE_FEATURE_SKY_WATCH=false`.

2. Generate each scenario once, from your branch, and use that file for both before and after. It works on a base that doesn't have the script.

   ```bash
   shots=$(mktemp -d)
   node apps/web/scripts/pr-screenshots/scenario.mjs week > $shots/week.js
   ```

3. Capture each scenario, in its own browser session:

   ```bash
   export AGENT_BROWSER_SESSION=<ticket>-after-week
   agent-browser --init-script $shots/week.js open about:blank
   agent-browser set viewport 1280 900
   agent-browser open http://localhost:<port>/
   agent-browser wait "html[data-settled]"
   agent-browser screenshot $shots/after-week-desktop.png

   agent-browser set viewport 390 844 2
   agent-browser wait 300
   agent-browser wait "html[data-settled]"
   agent-browser screenshot $shots/after-week-mobile.png
   agent-browser close
   ```

   The script adds `data-settled` to `<html>` once the page has stopped changing for 2.5 seconds, and removes it on the next change. After a click or resize, wait 300 ms and then for `data-settled` again.

   For `failed-section`, block the section's file before opening the app:

   ```bash
   agent-browser network route "**/size-velocity-scatter.tsx*" --abort
   ```

4. Open every image. Compare it with the mockups in `docs/design/` and the acceptance criteria, and fix any problem before going on. This step is done when each captured state has been checked at both sizes.

## Adding the evidence

- Put the main before/after tables under Evidence and the rest in `<details>`. [#125](https://github.com/dan10gc/neo-dashboard/pull/125) is an example.
- Keep images in the temporary folder and upload them with `--attach`. The repo is public, so the images are too.
- Refer to each image in the body by its filename, such as `![Dashboard after, desktop](after-week-desktop.png)`, with the body file in the same folder. `gh` replaces the filename with the uploaded URL.

  ```bash
  gh pr edit <number> --body-file $shots/body.md --attach $shots/before-week-desktop.png --attach $shots/after-week-desktop.png
  ```

- `gh stack submit --auto` creates a stack's draft PRs without images. Add each body and its images afterwards with `gh pr edit`.
- Include local results for lint, tests and build, and a before/after row for behaviour a picture can't show, such as keyboard use, timed refreshes and analytics.
- CI only targets PRs into `main`. If it doesn't run on a stacked PR, say so in the PR. It must pass once the PR targets `main`, before merging.
