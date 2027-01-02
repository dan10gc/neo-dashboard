import type { CloseApproaches } from "@neo-monitor/api-contract";
import { onlineManager } from "@tanstack/react-query";
import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, SIDEWAYS, renderApp } from "@/test/app";
import { blockStorage } from "@/test/blocked-storage";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { act } from "@/test/events";
import { savedWeek, weekWithClosestPha } from "@/test/fixtures/saved-week";
import { box, find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
  pendingCloseApproaches,
} from "@/test/mocks/close-approaches";

const LOADING = "Loading this week's asteroids…";
const FAILED = "Asteroid data isn't available right now";

/** The last widths before and after the layout changes */
const NARROWEST_DESKTOP = [1100, 800] as const;
const WIDEST_BAR = [1099, 800] as const;

const weekWithoutPhas: CloseApproaches = {
  ...savedWeek,
  passes: savedWeek.passes.map((pass) => ({ ...pass, isPha: false })),
};

const respondWith = (week: CloseApproaches) =>
  worker.use(closeApproaches(week));

const card = () => page.getByRole("region", { name: "Close approach alert" });
const findCard = () => find(card());
const bar = () => page.getByRole("button", { name: /^Alert level/ });
const findBar = () => find(bar());
const header = () => page.getByRole("banner");
const footer = () => page.getByRole("contentinfo");
const timeline = () => page.getByRole("group", { name: "Timeline" });
/** The timeline has its own, outside `main` */
const sceneStatus = () => page.getByRole("main").getByRole("status");

/** The value shown under a stat's label */
const stat = (card: Locator, label: string) =>
  card
    .getByRole("term")
    .elements()
    .find((term) => term.textContent === label)?.nextElementSibling
    ?.textContent;

/** The page fills the window exactly, so it doesn't scroll */
const expectOneScreen = ([width, height]: readonly [number, number]) => {
  const { scrollWidth, scrollHeight } = document.documentElement;
  expect({ scrollWidth, scrollHeight }).toEqual({
    scrollWidth: width,
    scrollHeight: height,
  });
  expect(box(header()).top).toBe(0);
  expect(box(footer()).bottom).toBe(height);
};

describe("Command center", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    onlineManager.setOnline(true);
    localStorage.clear();
    await page.viewport(414, 896);
  });

  describe("on desktop", () => {
    beforeEach(() => page.viewport(...DESKTOP));

    it("fills one screen with the header, the alert and the footer", async () => {
      await renderApp();
      const card = await findCard();

      expectOneScreen(DESKTOP);
      await expect
        .element(
          header().getByRole("heading", { level: 1, name: "NEO Monitor" })
        )
        .toBeVisible();
      await expect
        .element(header())
        .toHaveTextContent("See what's passing Earth this week");
      await expect.element(header()).toHaveTextContent("Data: NASA/JPL");
      expect(box(card).left).toBeLessThan(50);
      expect(box(card).right).toBeLessThan(DESKTOP[0] / 2);
      expect(box(card).top).toBeGreaterThan(box(header()).bottom);
      expect(box(card).bottom).toBeLessThan(box(footer()).top);
      await expect.element(bar()).not.toBeInTheDocument();
      expect(box(footer()).height).toBe(32);
    });

    it("explains the week with its level, the PHA behind it and four stats", async () => {
      await renderApp();
      const card = await findCard();

      await expect
        .element(card.getByRole("heading", { name: "Tracked" }))
        .toBeInTheDocument();
      const meter = card.getByRole("meter", { name: "Alert level" });
      await expect.element(meter).toHaveAttribute("aria-valuenow", "2");
      await expect.element(meter).toHaveAttribute("aria-valuemin", "1");
      await expect.element(meter).toHaveAttribute("aria-valuemax", "5");
      await expect
        .element(card)
        .toHaveTextContent(
          "Closest potentially hazardous pass this week: 5693 (1993 EA), estimated 1.2–2.6 km, 20.7 lunar distances on Wed, Dec 30."
        );
      expect(stat(card, "Tracked")).toBe("34");
      expect(stat(card, "PHAs")).toBe("2");
      expect(stat(card, "Closest object")).toBe("1.4 LD");
      expect(stat(card, "Fastest object")).toBe("41.5 km/s");
    });

    it("is level 1 in a week without PHAs, and names the closest object", async () => {
      respondWith(weekWithoutPhas);
      await renderApp();
      const card = await findCard();

      await expect
        .element(card.getByRole("heading", { name: "Routine" }))
        .toBeInTheDocument();
      await expect
        .element(card.getByRole("meter"))
        .toHaveAttribute("aria-valuenow", "1");
      await expect
        .element(card)
        .toHaveTextContent(
          "No potentially hazardous asteroids pass Earth this week. The closest object is 2026 YP, estimated 3–7 m, 1.4 lunar distances away on Sun, Dec 27."
        );
      expect(stat(card, "PHAs")).toBe("0");
    });

    it.each([
      { size: { kind: "measured", meters: 551 } as const, text: "551 m" },
      { size: null, text: "size unknown" },
    ])("shows a size as $text", async ({ size, text }) => {
      respondWith(weekWithClosestPha({ size }));
      await renderApp();

      await expect
        .element(await findCard())
        .toHaveTextContent(`5693 (1993 EA), ${text}, 20.7 lunar distances`);
    });

    it("gives the pass's UTC day, whatever the visitor's time zone", async () => {
      await setTimeZone("Pacific/Kiritimati");
      await renderApp();

      // Dec 31 in Kiritimati
      await expect
        .element(await findCard())
        .toHaveTextContent("on Wed, Dec 30.");
    });

    it.each([
      { week: savedWeek, level: "Tracked", score: 2, phas: 2 },
      { week: weekWithoutPhas, level: "Routine", score: 1, phas: 0 },
    ])(
      "links to the alert levels page and reports the level $level",
      async ({ week, level, score, phas }) => {
        const capture = vi.spyOn(posthog, "capture");
        respondWith(week);
        await renderApp();

        await userEvent.click(
          (await findCard()).getByRole("link", {
            name: "How alert levels work",
          })
        );

        await find(page.getByText("Understanding Close Approach Alerts"));
        expect(capture).toHaveBeenCalledWith(
          "close_approach_learn_more_clicked",
          {
            alert_level: level,
            alert_score: score,
            total_hazardous: phas,
            source: "close_approach_assessment_card",
          }
        );
      }
    );

    it("keeps the whole card within reach in a short window", async () => {
      await page.viewport(1280, 400);
      await renderApp();
      const card = await findCard();
      expectOneScreen([1280, 400]);

      const lastStat = card.getByText("Fastest object");
      lastStat.element().scrollIntoView();

      expect(box(lastStat).bottom).toBeLessThanOrEqual(box(footer()).top);
      expect(box(header()).top).toBe(0);
    });
  });

  describe("on a phone", () => {
    beforeEach(() => page.viewport(...MOBILE));

    it("fills one screen, with the alert as one line above the timeline", async () => {
      await renderApp();
      const bar = await findBar();

      expectOneScreen(MOBILE);
      await expect
        .element(
          header().getByRole("heading", { level: 1, name: "NEO Monitor" })
        )
        .toBeVisible();
      await expect
        .element(page.getByText("See what's passing Earth this week"))
        .not.toBeVisible();
      await expect.element(page.getByText("Data: NASA/JPL")).not.toBeVisible();
      await expect
        .element(bar)
        .toHaveTextContent("2 Tracked · closest PHA 20.7 LD");
      expect(box(bar).height).toBeGreaterThanOrEqual(44);
      expect(box(bar).height).toBeLessThan(60);
      expect(box(bar).bottom).toBeCloseTo(box(timeline()).top, 0);
      expect(box(timeline()).bottom).toBeCloseTo(box(footer()).top, 0);
      expect(box(footer()).height).toBe(44);
      await expect.element(card()).not.toBeInTheDocument();
    });

    it("says so on the bar when there are no PHAs", async () => {
      respondWith(weekWithoutPhas);
      await renderApp();

      await expect
        .element(await findBar())
        .toHaveTextContent("1 Routine · no PHAs this week");
    });

    it("opens the full card in a sheet, and returns the focus", async () => {
      await renderApp();
      const bar = await findBar();
      bar.element().focus();

      await userEvent.keyboard("{Enter}");

      const sheet = await find(
        page.getByRole("dialog", {
          name: "This week's alert level",
        })
      );
      const card = sheet.getByRole("region", {
        name: "Close approach alert",
      });
      await expect
        .element(card)
        .toHaveTextContent("5693 (1993 EA), estimated 1.2–2.6 km");
      expect(stat(card, "Tracked")).toBe("34");
      await expect
        .element(sheet)
        .toContainElement(document.activeElement as HTMLElement);

      await userEvent.keyboard("{Escape}");

      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      await expect.element(await findBar()).toHaveFocus();
    });
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP, find: findCard },
    { layout: "a phone", viewport: MOBILE, find: findBar },
    { layout: "a phone held sideways", viewport: SIDEWAYS, find: findBar },
  ])(
    "shows the frame and a placeholder of the same size while loading on $layout",
    async ({ viewport, find }) => {
      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      await page.viewport(...viewport);
      await renderApp();

      await expect.element(sceneStatus()).toHaveTextContent(LOADING);
      expectOneScreen(viewport);
      await expect.element(card()).not.toBeInTheDocument();
      await expect.element(bar()).not.toBeInTheDocument();
      await expect.element(page.getByRole("main")).not.toHaveTextContent(/\d/);
      const placeholder = box(page.getByTestId("alert-placeholder"));

      respond();
      const alert = box(await find());

      expect(alert.top).toBeCloseTo(placeholder.top, 0);
      expect(alert.width).toBeCloseTo(placeholder.width, 0);
      expect(alert.height).toBeCloseTo(placeholder.height, 0);
      await expect.element(sceneStatus()).toBeEmptyDOMElement();
    }
  );

  it("changes between the card and the bar at 1100px", async () => {
    await page.viewport(...WIDEST_BAR);
    await renderApp();
    await userEvent.click(await findBar());
    await find(page.getByRole("dialog"));

    await page.viewport(...NARROWEST_DESKTOP);
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    await expect.element(await findCard()).toBeVisible();
    await expect.element(bar()).not.toBeInTheDocument();
    await expect.element(page.getByText("Data: NASA/JPL")).toBeVisible();

    await page.viewport(...WIDEST_BAR);
    await expect.element(await findBar()).toBeVisible();
    await expect.element(card()).not.toBeInTheDocument();
    await expect.element(page.getByText("Data: NASA/JPL")).not.toBeVisible();
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])(
    "links to the credit, GitHub and alert levels on $layout",
    async ({ viewport }) => {
      await page.viewport(...viewport);
      await renderApp();
      await expect.element(sceneStatus()).toBeEmptyDOMElement();

      await expect
        .element(footer().getByRole("link", { name: "Daniel Gonzalez" }))
        .toHaveAttribute("href", "https://danielgc.design");
      await expect
        .element(footer().getByRole("link", { name: "GitHub" }))
        .toHaveAttribute("href", "https://github.com/dan10gc/neo-dashboard");
      for (const link of footer().getByRole("link").elements()) {
        expect(box(link).height).toBe(box(footer()).height);
      }

      await userEvent.click(
        footer().getByRole("link", { name: "Alert levels" })
      );
      await find(page.getByText("Understanding Close Approach Alerts"));
    }
  );

  describe("when the first load fails", () => {
    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "a phone", viewport: MOBILE },
    ])("says so, without a level, on $layout", async ({ viewport }) => {
      worker.use(failingCloseApproaches());
      await page.viewport(...viewport);
      await renderApp();

      await expect.element(page.getByText(FAILED)).toBeVisible();
      await expect.element(sceneStatus()).toHaveTextContent(FAILED);
      expectOneScreen(viewport);
      await expect
        .element(page.getByTestId("alert-placeholder"))
        .not.toBeInTheDocument();
      await expect.element(card()).not.toBeInTheDocument();
      await expect.element(bar()).not.toBeInTheDocument();
      expect(findLowContrastText()).toEqual([]);
    });

    it("says so when the browser is offline, and loads once it's back", async () => {
      onlineManager.setOnline(false);
      await renderApp();
      await expect.element(page.getByText(FAILED)).toBeVisible();

      await act(() => onlineManager.setOnline(true));

      await expect.element(await findBar()).toBeVisible();
      await expect.element(page.getByText(FAILED)).not.toBeInTheDocument();
    });
  });

  describe("requests", () => {
    const MINUTE = 60_000;
    let requests: string[];
    const listen = ({ request }: { request: Request }) => {
      const { origin, pathname } = new URL(request.url);
      // The dev server also sends the app's own code
      if (origin !== location.origin || pathname.startsWith("/api/")) {
        requests.push(request.url.replace(location.origin, ""));
      }
    };

    beforeEach(() => {
      requests = [];
      worker.events.on("request:start", listen);
      vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    });

    afterEach(() => {
      worker.events.removeListener("request:start", listen);
    });

    const passTime = (ms: number) => act(() => {
      vi.advanceTimersByTime(ms);
    });

    it("go only to our own API, every 30 minutes", async () => {
      await renderApp();
      await findBar();
      await passTime(29 * MINUTE);
      expect(requests).toEqual(["/api/close-approaches"]);

      await passTime(MINUTE);
      await expect
        .poll(() => requests)
        .toEqual(["/api/close-approaches", "/api/close-approaches"]);
    });

    it("wait while the page is hidden, and catch up when it's shown", async () => {
      await renderApp();
      await findBar();
      const visibility = vi
        .spyOn(document, "visibilityState", "get")
        .mockReturnValue("hidden");
      await passTime(90 * MINUTE);
      expect(requests).toHaveLength(1);

      visibility.mockReturnValue("visible");
      await act(() =>
        document.dispatchEvent(new Event("visibilitychange", { bubbles: true }))
      );

      await expect.poll(() => requests).toHaveLength(2);
    });

    it("keep the week on screen when one fails", async () => {
      await renderApp();
      await findBar();
      worker.use(failingCloseApproaches());

      await passTime(30 * MINUTE);
      await expect.poll(() => requests).toHaveLength(2);

      await expect.element(await findBar()).toHaveTextContent("2 Tracked");
      await expect.element(page.getByText(FAILED)).not.toBeInTheDocument();
    });
  });

  it("shows speed and size in the saved units", async () => {
    localStorage.setItem("unitSystem", "imperial");
    await page.viewport(...DESKTOP);
    await renderApp();
    const card = await findCard();

    await expect
      .element(card)
      .toHaveTextContent("estimated 3,841 ft–1.6 mi, 20.7 lunar");
    expect(stat(card, "Fastest object")).toBe("25.8 mi/s");
  });

  it("works when storage is blocked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
    await renderApp();

    await expect.element(await findBar()).toBeVisible();
  });

  it("has a text contrast of at least 4.5:1", async () => {
    await page.viewport(...DESKTOP);
    await renderApp();
    await findCard();
    expect(findLowContrastText()).toEqual([]);

    await page.viewport(...MOBILE);
    await findBar();
    expect(findLowContrastText()).toEqual([]);
  });
});
