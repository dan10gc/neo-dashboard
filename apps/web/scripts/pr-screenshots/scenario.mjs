/**
 * Prints a browser script that puts the web app in a named state, for the
 * before/after screenshots in pull requests. See docs/agents/pull-requests.md.
 *
 *   node apps/web/scripts/pr-screenshots/scenario.mjs week > /tmp/week.js
 *   agent-browser --init-script /tmp/week.js open http://localhost:5177
 *
 * The state comes from the browser, not the app, so one script gives the same
 * inputs to any branch, including branches older than this file.
 */
import { readFileSync } from "node:fs";

/** The first day of the saved week, 40 minutes after its last JPL check */
const NOW = Date.parse("2026-12-26T17:40:00Z");

const week = JSON.parse(
  readFileSync(
    new URL("../../../../packages/api-contract/saved/close-approaches.json", import.meta.url),
    "utf8"
  )
);

const weekWithoutPhas = {
  ...week,
  passes: week.passes.map((pass) => ({ ...pass, isPha: false })),
};

const closestPha = week.passes
  .filter((pass) => pass.isPha)
  .reduce((a, b) => (a.missDistanceAu.best <= b.missDistanceAu.best ? a : b));

/** The closest PHA inside the Moon's orbit, for the highest alert level */
const weekAtLevel5 = {
  ...week,
  passes: week.passes.map((pass) =>
    pass === closestPha
      ? { ...pass, missDistanceAu: { best: 0.002, min: 0.002, max: 0.002 } }
      : pass
  ),
};

const closest = week.passes.reduce((a, b) =>
  a.missDistanceAu.best <= b.missDistanceAu.best ? a : b
);

/** The closest asteroid without a path, so the scene can't draw it */
const weekWithClosestNotDrawn = {
  ...week,
  passes: week.passes.map((pass) =>
    pass === closest ? { ...pass, path: null } : pass
  ),
};

/**
 * The API's response, or "error" (HTTP 503), "pending" (never answers) or
 * "offline" (the browser loses its connection)
 */
const scenarios = {
  week,
  delayed: week,
  "earlier-week": week,
  ended: week,
  "no-phas": weekWithoutPhas,
  "level-5": weekAtLevel5,
  "not-drawn": weekWithClosestNotDrawn,
  offline: "offline",
  "failed-request": "error",
  loading: "pending",
};

/** The scenarios that aren't at `NOW` */
const times = {
  delayed: Date.parse("2026-12-26T21:00:00Z"),
  "earlier-week": Date.parse("2026-12-27T07:00:00Z"),
  ended: Date.parse("2027-01-02T07:00:00Z"),
};

/** Runs in the page before the app. It can't use anything outside itself. */
function setUpPage({ now, answer }) {
  // The clock stands still, so before and after show the same times
  const RealDate = Date;
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [now], newTarget),
    apply: () => new RealDate(now).toString(),
    get: (target, key) => (key === "now" ? () => now : Reflect.get(target, key)),
  });

  const answerApi = async () => {
    if (answer === "pending") return new Promise(() => {});
    if (answer === "error") return new Response(null, { status: 503 });
    if (answer === "offline") {
      // React Query starts listening for this just after its first request
      await new Promise((resolve) => setTimeout(resolve, 100));
      window.dispatchEvent(new Event("offline"));
      throw new TypeError("Failed to fetch");
    }
    return Response.json(answer);
  };

  const realFetch = window.fetch;
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location);
    if (url.origin === location.origin) {
      return url.pathname === "/api/close-approaches"
        ? answerApi()
        : realFetch(input, init);
    }
    // Nothing else gets through, such as PostHog
    throw new TypeError(`Blocked by the screenshot scenario: ${url.origin}`);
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

const options = JSON.stringify({ now: times[name] ?? NOW, answer: scenarios[name] });
console.log(`(${setUpPage})(${options});`);
