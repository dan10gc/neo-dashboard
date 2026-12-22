/**
 * Prints a browser script that puts the web app in a named state, for the
 * before/after screenshots in pull requests. See docs/agents/pull-requests.md.
 *
 *   node apps/web/scripts/pr-screenshots/scenario.mjs week > /tmp/week.js
 *   agent-browser --init-script /tmp/week.js open http://localhost:5177
 *
 * The state comes from the browser, not the app, so one script gives the same
 * inputs to any branch, including branches older than this file.
 *
 * Needs Node 22.18 or later, which can import the TypeScript fixture.
 */
import { readFileSync } from "node:fs";

import { mockSpecialEvent3 } from "../../src/test/fixtures/specialEvents.ts";

/** The first day of the fixture week, with some passes over and most to come */
const NOW = Date.parse("2026-12-21T15:00:00Z");
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const week = JSON.parse(
  readFileSync(
    new URL("../../src/test/fixtures/neoWeekResponse.json", import.meta.url),
    "utf8"
  )
);

const weekWithoutPhas = {
  ...week,
  near_earth_objects: Object.fromEntries(
    Object.entries(week.near_earth_objects).map(([date, asteroids]) => [
      date,
      asteroids.map((asteroid) => ({
        ...asteroid,
        is_potentially_hazardous_asteroid: false,
      })),
    ])
  ),
};

// The fixture's date is in the past, which hides the banner's countdown
const upcomingPhaEvent = {
  ...mockSpecialEvent3,
  eventTimestamp: NOW + 2 * DAY_MS,
  eventDate: new Date(NOW + 2 * DAY_MS).toISOString(),
};

/**
 * - `feed`: NASA's response, or "error" (HTTP 500), "pending" (never answers) or
 *   "offline" (the browser loses its connection)
 * - `laterMs`: moves the clock this far forward once the feed has loaded
 * - `refetch`: then makes the app refetch, which fails
 * - `events`: the active special events
 */
const scenarios = {
  week: { feed: week },
  "no-phas": { feed: weekWithoutPhas },
  "no-data": { feed: "offline" },
  "failed-request": { feed: "error" },
  "failed-refresh": { feed: week, laterMs: 10 * MINUTE_MS, refetch: true },
  "delayed-data": { feed: week, laterMs: 3 * 60 * MINUTE_MS },
  loading: { feed: "pending" },
  "event-banner": { feed: week, events: [upcomingPhaEvent] },
  // Also needs a blocked chunk, which only agent-browser can do. See the doc
  "failed-section": { feed: week },
};

/** Runs in the page before the app. It can't use anything outside itself. */
function setUpPage({ now, feed, laterMs = 0, refetch = false, events = [] }) {
  // The clock stands still, so before and after show the same times
  const RealDate = Date;
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [now], newTarget),
    apply: () => new RealDate(now).toString(),
    get: (target, key) => (key === "now" ? () => now : Reflect.get(target, key)),
  });

  let hasAnswered = false;
  const answerFeed = async () => {
    const never = new Promise(() => {});
    if (feed === "pending") return never;
    if (feed === "error") return new Response(null, { status: 500 });
    if (feed === "offline") {
      // React Query starts listening for this just after its first request
      await new Promise((resolve) => setTimeout(resolve, 100));
      window.dispatchEvent(new Event("offline"));
      throw new TypeError("Failed to fetch");
    }
    if (hasAnswered) {
      return refetch ? new Response(null, { status: 500 }) : never;
    }
    hasAnswered = true;
    if (laterMs) setTimeout(moveClock, 1000);
    return Response.json(feed);
  };
  const moveClock = () => {
    now += laterMs;
    // React Query refetches old data when the page is shown again
    if (refetch) window.dispatchEvent(new Event("visibilitychange"));
  };

  const realFetch = window.fetch;
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location);
    if (url.hostname === "api.nasa.gov") return answerFeed();
    if (url.origin === location.origin) return realFetch(input, init);
    // Nothing else gets through, so PostHog can't turn a feature flag on
    throw new TypeError(`Blocked by the screenshot scenario: ${url.origin}`);
  };

  window.EventSource = class extends EventTarget {
    constructor() {
      super();
      setTimeout(() => {
        this.onopen?.(new Event("open"));
        this.dispatchEvent(
          new MessageEvent("event:batch", { data: JSON.stringify(events) })
        );
      });
    }
    close() {}
  };

  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = ".tsqd-parent-container { display: none !important; }";
    document.head.append(style);

    // <html data-settled> is present once the page has stopped changing.
    // The wait is longer than the app's own timers, such as a request's retry
    const root = document.documentElement;
    let timeout;
    const restart = () => {
      root.removeAttribute("data-settled");
      clearTimeout(timeout);
      timeout = setTimeout(() => root.setAttribute("data-settled", ""), 2500);
    };
    new MutationObserver(restart).observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    window.addEventListener("resize", restart);
    restart();
  });
}

const name = process.argv[2];
if (!Object.hasOwn(scenarios, name ?? "")) {
  console.error(
    `Usage: scenario.mjs <name>\nNames: ${Object.keys(scenarios).join(", ")}`
  );
  process.exit(1);
}

const options = JSON.stringify({ now: NOW, ...scenarios[name] });
console.log(`(${setUpPage})(${options});`);
