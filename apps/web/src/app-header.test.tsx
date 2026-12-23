import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setReducedMotion,
} from "@/test/browser-settings";
import {
  API_URL,
  refetchNeoData,
  setupDashboardTests,
} from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { failingNeoFeed, NASA_FEED_URL } from "@/test/mocks/neo-feed";

describe("App header", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(async () => {
    await page.viewport(414, 896);
  });

  describe("navigation", () => {
    const BRAND = "NEO MonitorReal-time asteroid tracking";
    const nav = () => screen.getByRole("navigation", { name: "Main" });
    const links = () =>
      within(nav())
        .getAllByRole("link")
        .map((link) => link.textContent);
    const currentPage = () =>
      within(nav()).getByRole("link", { current: "page" });

    it("lists both pages on desktop and marks the current one", async () => {
      await page.viewport(...DESKTOP);
      renderApp();
      expect(links()).toEqual(["Dashboard", "Alert levels"]);
      expect(currentPage()).toHaveTextContent("Dashboard");

      fireEvent.click(within(nav()).getByRole("link", { name: "Alert levels" }));
      await screen.findByText("Understanding Close Approach Alerts");
      expect(links()).toEqual(["Dashboard", "Alert levels"]);
      expect(currentPage()).toHaveTextContent("Alert levels");

      fireEvent.click(within(nav()).getByRole("link", { name: "Dashboard" }));
      await screen.findByRole("heading", { name: "Near-Earth Objects Monitor" });
      expect(currentPage()).toHaveTextContent("Dashboard");
    });

    it("links the title to the dashboard on mobile, without a menu", async () => {
      await page.viewport(...MOBILE);
      renderApp("/close-approach-info");
      await screen.findByText("Understanding Close Approach Alerts");
      expect(links()).toEqual([BRAND, "Alert levels"]);
      expect(currentPage()).toHaveTextContent("Alert levels");
      expect(screen.queryByRole("button", { name: /menu/i })).toBeNull();

      fireEvent.click(within(nav()).getByRole("link", { name: /NEO Monitor/ }));
      await screen.findByRole("heading", { name: "NEO Monitor", level: 1 });
      expect(links()).toEqual([BRAND, "Alert levels"]);
      expect(currentPage()).toHaveTextContent("NEO Monitor");
    });

    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "mobile", viewport: MOBILE },
    ])("leaves one main heading per page on $layout", async ({ viewport }) => {
      await page.viewport(...viewport);
      const { unmount } = renderApp();
      expect(await screen.findAllByRole("heading", { level: 1 })).toHaveLength(1);
      unmount();

      renderApp("/close-approach-info");
      await screen.findByText("Understanding Close Approach Alerts");
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    });
  });

  const NOW = new Date("2026-12-24T12:00:00Z");
  const MINUTE = 60_000;

  const panel = () => screen.getByRole("region", { name: "Telemetry" });
  const queryPanel = () => screen.queryByRole("region", { name: "Telemetry" });
  const toggle = () => screen.getByRole("button", { name: /Telemetry/ });
  const readout = (label: string) =>
    within(panel()).getByText(label, { selector: "dt" }).parentElement!;

  // Stops the clock, and moves the header's own timer and the refresh by hand
  const stopTime = () =>
    vi.useFakeTimers({
      now: NOW,
      toFake: ["Date", "setInterval", "clearInterval"],
    });
  const passTime = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  const renderLoadedApp = async () => {
    const view = renderApp();
    await screen.findByText("Close approaches");
    return view;
  };

  describe("telemetry on desktop", () => {
    beforeEach(() => page.viewport(...DESKTOP));

    it("shows the tracking window, upcoming passes, feed, status and time", async () => {
      stopTime();
      await renderLoadedApp();

      expect(readout("Tracking window")).toHaveTextContent(
        "Dec 24 – 30, 2026 UTC"
      );
      // 40 objects and 3 PHAs are tracked, but the others have passed
      expect(readout("Upcoming")).toHaveTextContent("19 · 1 PHA");
      expect(readout("Feed")).toHaveTextContent("NASA NeoWs");
      expect(readout("Status")).toHaveTextContent("LIVE · just now");
      expect(readout("UTC")).toHaveTextContent("12:00:00");
      expect(screen.queryByRole("button", { name: /Telemetry/ })).toBeNull();
    });

    it("keeps the time, upcoming passes and the data's age current", async () => {
      stopTime();
      await renderLoadedApp();

      passTime(2 * MINUTE);

      expect(readout("UTC")).toHaveTextContent("12:02:00");
      expect(readout("Status")).toHaveTextContent("LIVE · 2m ago");

      // The next pass is at 13:31
      worker.use(failingNeoFeed());
      vi.setSystemTime(new Date("2026-12-24T13:31:00Z"));
      passTime(1000);
      expect(readout("Upcoming")).toHaveTextContent("18 · 1 PHA");
    });

    it("says DELAYED in another colour once the last update is an hour old", async () => {
      stopTime();
      await renderLoadedApp();
      const live = getComputedStyle(within(panel()).getByText("LIVE")).color;

      vi.setSystemTime(NOW.getTime() + 59 * MINUTE);
      passTime(1000);
      expect(readout("Status")).toHaveTextContent("LIVE · 59m ago");

      vi.setSystemTime(NOW.getTime() + 60 * MINUTE);
      passTime(1000);
      expect(readout("Status")).toHaveTextContent("DELAYED · 1h ago");
      expect(
        getComputedStyle(within(panel()).getByText("DELAYED")).color
      ).not.toBe(live);
    });

    it("says DELAYED after a failed update, until one works", async () => {
      const { queryClient } = await renderLoadedApp();
      worker.use(failingNeoFeed());
      await refetchNeoData(queryClient);
      await waitFor(() =>
        expect(readout("Status")).toHaveTextContent("DELAYED · just now")
      );

      worker.use(
        http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
      );
      await refetchNeoData(queryClient);
      await waitFor(() =>
        expect(readout("Status")).toHaveTextContent("LIVE · just now")
      );
    });

    it("stays LIVE without the special events connection", async () => {
      worker.use(
        http.get(`${API_URL}/api/events/stream`, () => HttpResponse.error())
      );
      await renderLoadedApp();

      expect(readout("Status")).toHaveTextContent("LIVE");
      expect(document.body).not.toHaveTextContent("OFFLINE");
    });
  });

  describe("telemetry on mobile", () => {
    beforeEach(() => page.viewport(...MOBILE));

    it("sums up the week in one line, with the details closed", async () => {
      stopTime();
      await renderLoadedApp();

      const strip = toggle().parentElement!;
      expect(strip).toHaveTextContent("LIVE · Dec 24–30 · 19 upcoming");
      expect(strip.getBoundingClientRect().height).toBeLessThan(50);
      expect(toggle()).toHaveAttribute("aria-expanded", "false");
      expect(queryPanel()).toBeNull();
      expect(screen.getByText("Tracking window")).not.toBeVisible();
    });

    it("opens and closes with Enter and Space, and keeps the focus", async () => {
      await renderLoadedApp();
      toggle().focus();

      for (const key of ["{Enter}", " "]) {
        await act(() => userEvent.keyboard(key));
        expect(toggle()).toHaveAttribute("aria-expanded", "true");
        expect(readout("Feed")).toHaveTextContent("NASA NeoWs");
        expect(toggle()).toHaveFocus();

        await act(() => userEvent.keyboard(key));
        expect(toggle()).toHaveAttribute("aria-expanded", "false");
        expect(queryPanel()).toBeNull();
        expect(toggle()).toHaveFocus();
      }
    });

    it("starts closed again on the next visit", async () => {
      const { unmount } = await renderLoadedApp();
      fireEvent.click(toggle());
      expect(queryPanel()).not.toBeNull();
      unmount();

      await renderLoadedApp();

      expect(queryPanel()).toBeNull();
    });

    it("opens at once with reduced motion on", async () => {
      await renderLoadedApp();
      fireEvent.click(toggle());
      expect(panel().getAnimations()).not.toHaveLength(0);
      fireEvent.click(toggle());

      await setReducedMotion(true);
      fireEvent.click(toggle());

      expect(panel().getAnimations()).toHaveLength(0);
    });

    it("never announces the clock", async () => {
      await renderLoadedApp();
      fireEvent.click(toggle());

      const clock = readout("UTC");
      expect(
        clock.closest(
          "[role=status], [role=alert], [role=log], [aria-live]:not([aria-live=off])"
        )
      ).toBeNull();
    });

    it("leaves the alert card in view on first load", async () => {
      await renderLoadedApp();

      // The placeholder shows until the Sky Watch flag is known
      const card = await screen.findByRole(
        "region",
        { name: "Close approach alert" },
        { timeout: 5_000 }
      );
      const { top, bottom } = card.getBoundingClientRect();
      expect(top).toBeGreaterThan(0);
      expect(bottom).toBeLessThan(MOBILE[1]);
      expect(document.documentElement.scrollWidth).toBe(MOBILE[0]);
    });
  });

  it("lines up with the page at widths between the breakpoints", async () => {
    await page.viewport(1200, 900);
    await renderLoadedApp();

    const card = screen
      .getByText("Close approaches")
      .closest("[data-slot=card]")!;
    const telemetry = panel().querySelector("[data-slot=card]")!;
    expect(telemetry.getBoundingClientRect().right).toBeCloseTo(
      card.getBoundingClientRect().right,
      0
    );
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "mobile", viewport: MOBILE },
  ])("loads without moving the page on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    let finishRequest = () => {};
    const requestFinished = new Promise<void>((resolve) => {
      finishRequest = resolve;
    });
    worker.use(
      http.get(NASA_FEED_URL, async () => {
        await requestFinished;
        return HttpResponse.json(mockNeoWeekResponse);
      })
    );
    renderApp();

    // The title and the telemetry, open on both layouts
    const button = screen.queryByRole("button", { name: /Telemetry/ });
    if (button) fireEvent.click(button);
    const layout = () => {
      const { top, height } = panel().getBoundingClientRect();
      return { top: Math.round(top), height: Math.round(height) };
    };
    await waitFor(() => expect(panel().getAnimations()).toHaveLength(0));
    const loading = layout();
    expect(screen.queryByText("LIVE")).toBeNull();

    finishRequest();
    await screen.findByText("Close approaches");

    expect(layout()).toEqual(loading);
  });

  describe("automatic refresh", () => {
    let requests: number;

    beforeEach(async () => {
      await page.viewport(...DESKTOP);
      requests = 0;
      worker.use(
        http.get(NASA_FEED_URL, () => {
          requests += 1;
          return HttpResponse.json(mockNeoWeekResponse);
        })
      );
      stopTime();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("fetches the data again every 30 minutes", async () => {
      await renderLoadedApp();
      passTime(29 * MINUTE);
      expect(requests).toBe(1);

      passTime(MINUTE);
      await waitFor(() => expect(requests).toBe(2));
      await waitFor(() => expect(readout("Status")).toHaveTextContent("just now"));

      passTime(30 * MINUTE);
      await waitFor(() => expect(requests).toBe(3));
    });

    it("waits while the page is hidden, and catches up when it's shown", async () => {
      await renderLoadedApp();
      const visibility = vi
        .spyOn(document, "visibilityState", "get")
        .mockReturnValue("hidden");
      passTime(90 * MINUTE);
      expect(requests).toBe(1);

      visibility.mockReturnValue("visible");
      fireEvent(document, new Event("visibilitychange", { bubbles: true }));

      await waitFor(() => expect(requests).toBe(2));
    });
  });
});
