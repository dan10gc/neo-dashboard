import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { findChart } from "@/test/charts";
import { refetchNeoData, setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";

// How the page places, loads and refreshes these sections. What each one does
// by itself is tested beside its component.

const findTable = () =>
  screen.findByRole("region", { name: "Close approaches" });
const findPerDay = () =>
  screen.findByRole("region", { name: "Approaches per day" });
const findSizeVsSpeed = () =>
  screen.findByRole("region", { name: "Size vs. speed" });

const box = (element: Element) => element.getBoundingClientRect();

const setup = (viewport: readonly [number, number]) => {
  setupDashboardTests();

  beforeEach(async () => {
    await page.viewport(...viewport);
    vi.useFakeTimers({
      now: new Date("2026-12-21T14:00:00Z"),
      toFake: ["Date"],
    });
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(async () => {
    vi.useRealTimers();
    await page.viewport(414, 896);
  });
};

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Dashboard table and charts on $layout", ({ viewport }) => {
  setup(viewport);

  it.each([
    { skeleton: "close-approaches-skeleton", findSection: findTable },
    { skeleton: "approaches-per-day-skeleton", findSection: findPerDay },
    { skeleton: "size-vs-speed-skeleton", findSection: findSizeVsSpeed },
  ])("load in place of $skeleton, at the same size", async ({
    skeleton,
    findSection,
  }) => {
    let respond = () => {};
    const responded = new Promise<void>((resolve) => {
      respond = resolve;
    });
    worker.use(
      http.get(NASA_FEED_URL, async () => {
        await responded;
        return HttpResponse.json(mockNeoWeekResponse);
      })
    );
    renderApp();
    const { width, height } = box(await screen.findByTestId(skeleton));

    respond();
    const section = await findSection();

    expect(box(section).width).toBeCloseTo(width, 0);
    expect(box(section).height).toBeCloseTo(height, 0);
  });

  it("keep the table's filter and expanded rows after a refresh", async () => {
    const { queryClient } = renderApp();
    const table = within(await findTable());
    fireEvent.click(table.getByRole("button", { name: "Show all 40" }));
    fireEvent.click(table.getByRole("button", { name: "PHA only" }));

    await refetchNeoData(queryClient);

    const filter = table.getByRole("button", { name: "PHA only" });
    expect(filter).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(filter);
    expect(table.getByRole("button", { name: "Show less" })).toBeVisible();
  });

  it("fit the page's width with every object showing", async () => {
    renderApp();
    const table = within(await findTable());
    fireEvent.click(table.getByRole("button", { name: "Show all 40" }));

    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
  });

  it("replace the carousel and the catalog", async () => {
    renderApp();
    await findTable();

    expect(screen.queryByText("Asteroid Catalog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next approach" })
    ).not.toBeInTheDocument();
  });
});

describe("Dashboard table and chart positions", () => {
  setup(DESKTOP);

  it("have the charts side by side below the table on desktop", async () => {
    renderApp();
    const table = await findTable();
    const perDay = await findPerDay();
    const sizeVsSpeed = await findSizeVsSpeed();

    await waitFor(() => {
      expect(box(sizeVsSpeed).left).toBeGreaterThan(box(perDay).right);
      expect(box(sizeVsSpeed).top).toBe(box(perDay).top);
      expect(box(sizeVsSpeed).height).toBe(box(perDay).height);
      expect(box(sizeVsSpeed).top).toBeGreaterThan(box(table).bottom);
    });
  });

  it("have size vs. speed last on mobile", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    const perDay = await findPerDay();
    const sizeVsSpeed = await findSizeVsSpeed();

    await waitFor(() =>
      expect(box(sizeVsSpeed).top).toBeGreaterThan(box(perDay).bottom)
    );
  });
});

// The steps in issue #103, once on the whole page. Each chart's own tests cover
// the rest
describe("Dashboard table and charts when the screen gets narrower", () => {
  setup(DESKTOP);

  it("don't make the page scroll sideways", async () => {
    renderApp();
    const section = await findPerDay();
    await findSizeVsSpeed();
    const chart = await findChart(section);
    const { right, top, height } = box(chart);
    // Opens the last day's tooltip, at the right edge
    fireEvent.mouseMove(chart, {
      clientX: right - 20,
      clientY: top + height / 2,
    });
    const tooltip = section.querySelector(".recharts-tooltip-wrapper")!;
    // Beyond the narrower page
    await waitFor(() => {
      expect(tooltip).toBeVisible();
      expect(box(tooltip).right).toBeGreaterThan(400);
      expect(tooltip.getAnimations()).toEqual([]);
    });

    await act(() => page.viewport(375, 800));

    await waitFor(() => {
      expect(box(section).width).toBeLessThan(375);
      expect(document.documentElement.scrollWidth).toBe(375);
    });
  });
});
