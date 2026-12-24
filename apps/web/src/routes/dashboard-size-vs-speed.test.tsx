import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import * as analytics from "@/lib/analytics";
import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";
import type { NearEarthObject, NeoFeedResponse } from "@/types/neo";

const AMBER = "rgb(245, 166, 35)";
const TEAL_GREY = "rgb(94, 138, 150)";

const mockFeed = (response: NeoFeedResponse) =>
  worker.use(http.get(NASA_FEED_URL, () => HttpResponse.json(response)));

/** The week with every object changed */
const weekWith = (
  change: (neo: NearEarthObject) => NearEarthObject
): NeoFeedResponse => ({
  ...mockNeoWeekResponse,
  near_earth_objects: Object.fromEntries(
    Object.entries(mockNeoWeekResponse.near_earth_objects).map(
      ([date, neos]) => [date, neos.map(change)]
    )
  ),
});

/** The week with some objects' diameters changed, by name, in meters */
const weekWithSizes = (sizes: Record<string, number>) =>
  weekWith((neo) =>
    neo.name in sizes
      ? {
          ...neo,
          estimated_diameter: {
            ...neo.estimated_diameter,
            meters: {
              estimated_diameter_min: sizes[neo.name] / Math.sqrt(5),
              estimated_diameter_max: sizes[neo.name],
            },
          },
        }
      : neo
  );

const findSection = () =>
  screen.findByRole("region", { name: "Size vs. speed" });

const queryPoints = (section: HTMLElement) => [
  ...section.querySelectorAll<SVGElement>(
    ".recharts-scatter-symbol > :is(path, circle)"
  ),
];

const nextFrame = () =>
  act(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  );

/** Waits for the chart, which is drawn again once its width is known */
const findPoints = async (section: HTMLElement, count = 40) => {
  await waitFor(() => expect(queryPoints(section)).toHaveLength(count), {
    timeout: 3_000,
  });
  let chart: Element | null = null;
  while (chart !== section.querySelector(".recharts-wrapper")) {
    chart = section.querySelector(".recharts-wrapper");
    await nextFrame();
    await nextFrame();
  }
  return queryPoints(section);
};

const box = (element: Element) => element.getBoundingClientRect();

const plotOf = (section: HTMLElement) =>
  section.querySelector(".recharts-cartesian-grid")!;

const expectInside = (inner: Element, outer: Element) => {
  expect(box(inner).left).toBeGreaterThanOrEqual(box(outer).left);
  expect(box(inner).right).toBeLessThanOrEqual(box(outer).right);
  expect(box(inner).top).toBeGreaterThanOrEqual(box(outer).top);
  expect(box(inner).bottom).toBeLessThanOrEqual(box(outer).bottom);
};

const ticks = (section: HTMLElement, axis: "xAxis" | "yAxis") => [
  ...section.querySelectorAll(
    `.recharts-${axis} .recharts-cartesian-axis-tick-value`
  ),
];

const setupWeek = (viewport: readonly [number, number]) => {
  setupDashboardTests();

  beforeEach(async () => {
    await page.viewport(...viewport);
    vi.useFakeTimers({
      now: new Date("2026-12-21T14:00:00Z"),
      toFake: ["Date"],
    });
    mockFeed(mockNeoWeekResponse);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await page.viewport(414, 896);
  });
};

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Size vs. speed on $layout", ({ viewport }) => {
  setupWeek(viewport);

  it("draws PHAs as amber diamonds and other objects as teal-grey circles", async () => {
    renderApp();
    const points = await findPoints(await findSection());
    const drawn = points.map(
      (point) => `${point.tagName} ${getComputedStyle(point).fill}`
    );

    expect(drawn.filter((d) => d === `path ${AMBER}`)).toHaveLength(3);
    expect(drawn.filter((d) => d === `circle ${TEAL_GREY}`)).toHaveLength(37);
  });

  it("names both shapes in a legend", async () => {
    renderApp();
    const section = await findSection();

    expect(
      within(section).getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other"]);
    expect(section).not.toHaveTextContent(/safe|non-hazardous|largest|fastest/i);
  });

  it("has size steps from 10 m to 100 km that don't overlap", async () => {
    renderApp();
    const section = await findSection();
    await findPoints(section);
    const steps = ticks(section, "xAxis");

    expect(steps.map((tick) => tick.textContent)).toEqual([
      "10 m", "100 m", "1 km", "10 km", "100 km",
    ]);
    steps.slice(1).forEach((step, i) => {
      expect(box(step).left).toBeGreaterThan(box(steps[i]).right);
    });
  });

  it.each<{ week: string; sizes: Record<string, number> }>([
    { week: "a normal week", sizes: {} },
    {
      week: "a week with tiny and huge objects",
      sizes: { "(2013 UX2)": 0.4, "(2015 XG352)": 99_000 },
    },
  ])("shows every object in full in $week", async ({ sizes }) => {
    mockFeed(weekWithSizes(sizes));
    renderApp();
    const section = await findSection();
    const points = await findPoints(section);

    for (const point of points) expectInside(point, plotOf(section));
  });

  it("keeps axis labels outside the plot", async () => {
    renderApp();
    const section = await findSection();
    await findPoints(section);
    const plot = box(plotOf(section));

    for (const tick of ticks(section, "yAxis")) {
      expect(box(tick).right).toBeLessThanOrEqual(plot.left);
    }
    const captions = [
      ...ticks(section, "xAxis"),
      within(section).getByText("Speed, km/s ↑ · Diameter →"),
    ];
    for (const caption of captions) {
      expect(box(caption).top).toBeGreaterThanOrEqual(plot.bottom);
      expect(box(caption).right).toBeLessThanOrEqual(box(section).right);
    }
  });

  it("is about 280px tall", async () => {
    renderApp();
    const section = await findSection();
    await findPoints(section);
    expect(box(section.querySelector(".recharts-wrapper")!).height).toBe(280);
  });

  it("has a placeholder of the same size", async () => {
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
    const { width, height } = box(
      await screen.findByTestId("size-vs-speed-skeleton")
    );

    respond();
    const section = await findSection();

    expect(box(section).width).toBeCloseTo(width, 0);
    expect(box(section).height).toBeCloseTo(height, 0);
  });

  it("says so when there are no objects", async () => {
    mockFeed({
      ...mockNeoWeekResponse,
      element_count: 0,
      near_earth_objects: {},
    });
    renderApp();

    expect(await findSection()).toHaveTextContent(
      "No objects pass near Earth this week"
    );
  });
});

const center = (element: Element) => {
  const { left, top, width, height } = box(element);
  return { x: left + width / 2, y: top + height / 2 };
};

/** Moves the mouse near a point, then clicks, as a tap does */
const tap = (section: HTMLElement, x: number, y: number) => {
  const target = section.querySelector(".recharts-wrapper")!;
  const at = { clientX: x, clientY: y };
  fireEvent.pointerUp(target, at);
  fireEvent.mouseMove(target, at);
  fireEvent.click(target, at);
};

const queryDetails = () => screen.queryByRole("tooltip");

/** The diamonds, from smallest to largest: (2019 YZ3), 208023 and 33342 */
const findPhas = async (section: HTMLElement) =>
  (await findPoints(section))
    .filter((point) => point.tagName === "path")
    .sort((a, b) => box(a).left - box(b).left);

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Size vs. speed details on $layout", ({ viewport }) => {
  setupWeek(viewport);

  it("shows a PHA's name, size and speed as the table does", async () => {
    renderApp();
    const section = await findSection();
    const { x, y } = center((await findPhas(section))[2]);

    // Near the point, not on it
    tap(section, x + 12, y + 12);

    const details = queryDetails()!;
    expect(details).toHaveTextContent(
      "33342 (1998 WT24)Diameter: 1.5 kmSpeed: 12.2 km/s◆ Potentially hazardous"
    );
    expectInside(details, section);
  });

  it("rounds an object's size down, as the table does", async () => {
    // Alone in the corner, so it is the nearest point
    mockFeed(weekWithSizes({ "(2013 UX2)": 0.4 }));
    renderApp();
    const section = await findSection();
    const [first] = (await findPoints(section)).sort(
      (a, b) => box(a).left - box(b).left
    );
    const { x, y } = center(first);

    tap(section, x, y);

    expect(queryDetails()).toHaveTextContent(
      "(2013 UX2)Diameter: <1 mSpeed: 3.0 km/s● Other"
    );
    expectInside(queryDetails()!, section);
  });

  it("highlights the point it picked", async () => {
    renderApp();
    const section = await findSection();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x + 12, y + 12);

    const ring = center(within(section).getByTestId("selected-point"));
    expect(ring.x).toBeCloseTo(x, 0);
    expect(ring.y).toBeCloseTo(y, 0);
  });

  it("shows nothing for empty space, and closes there", async () => {
    renderApp();
    const section = await findSection();
    const { x, y } = center((await findPhas(section))[2]);
    const plot = box(plotOf(section));

    tap(section, plot.right - 5, plot.top + 5);
    expect(queryDetails()).toBeNull();

    tap(section, x, y);
    expect(queryDetails()).not.toBeNull();
    tap(section, plot.right - 5, plot.top + 5);
    expect(queryDetails()).toBeNull();
  });

  it("stays open until there is a tap outside the chart", async () => {
    renderApp();
    const section = await findSection();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x, y);
    expect(queryDetails()).not.toBeNull();

    fireEvent.pointerUp(screen.getByText("This week near Earth"));

    expect(queryDetails()).toBeNull();
  });
});

const findCards = async () => ({
  table: await screen.findByRole("region", { name: "Close approaches" }),
  perDay: await screen.findByRole("region", { name: "Approaches per day" }),
  sizeVsSpeed: await findSection(),
});

describe("Size vs. speed position", () => {
  setupWeek(DESKTOP);

  it("is beside approaches per day and below the table on desktop", async () => {
    renderApp();
    const { table, perDay, sizeVsSpeed } = await findCards();

    await waitFor(() => {
      expect(box(sizeVsSpeed).left).toBeGreaterThan(box(perDay).right);
      expect(box(sizeVsSpeed).top).toBe(box(perDay).top);
      expect(box(sizeVsSpeed).height).toBe(box(perDay).height);
      expect(box(sizeVsSpeed).top).toBeGreaterThan(box(table).bottom);
    });
  });

  it("is last on mobile", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    const { perDay, sizeVsSpeed } = await findCards();

    await waitFor(() =>
      expect(box(sizeVsSpeed).top).toBeGreaterThan(box(perDay).bottom)
    );
  });
});

// The steps in issue #103
describe("Size vs. speed when the screen gets narrower", () => {
  setupWeek(DESKTOP);

  it.each([
    { details: "open", from: 812 },
    { details: "closed again", from: 812 },
    { details: "open", from: 1280 },
    { details: "closed again", from: 1280 },
  ])(
    "doesn't scroll sideways from $from px with the details $details",
    async ({ details, from }) => {
      // The largest object, at the right edge
      mockFeed(weekWithSizes({ "33342 (1998 WT24)": 90_000 }));
      await page.viewport(from, 800);
      renderApp();
      const section = await findSection();
      const before = center((await findPhas(section))[2]);
      tap(section, before.x, before.y);
      expectInside(queryDetails()!, section);
      if (details === "closed again") {
        fireEvent.mouseLeave(section.querySelector(".recharts-wrapper")!);
        fireEvent.pointerUp(document.body);
        expect(queryDetails()).toBeNull();
      }

      await act(() => page.viewport(375, 800));
      await waitFor(() =>
        expect(
          box(section.querySelector(".recharts-wrapper")!).width
        ).toBeLessThan(375)
      );
      await waitFor(() =>
        expect(document.documentElement.scrollWidth).toBe(375)
      );
      expect(queryDetails()).toBeNull();

      // The details still work at the new size
      const after = center((await findPhas(section))[2]);
      tap(section, after.x, after.y);
      expectInside(queryDetails()!, section);
      expect(document.documentElement.scrollWidth).toBe(375);
    }
  );
});

describe("Size vs. speed by keyboard", () => {
  setupWeek(DESKTOP);

  it("goes through the objects by size with the arrow keys", async () => {
    renderApp();
    const section = await findSection();
    await findPoints(section);
    const chart = within(section).getByRole("application", {
      name: /arrow keys/,
    });
    act(() => chart.focus());
    expect(chart).toHaveFocus();
    expect(queryDetails()).toBeNull();

    // The largest object is last
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(queryDetails()).toHaveTextContent("33342 (1998 WT24)");
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(queryDetails()).toHaveTextContent("(2000 FX13)");
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(queryDetails()).toHaveTextContent("33342 (1998 WT24)");
    // From the last to the first
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(queryDetails()).toHaveTextContent("Diameter: 8 m");

    fireEvent.keyDown(chart, { key: "Escape" });
    expect(queryDetails()).toBeNull();
    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(queryDetails()).not.toBeNull();
    act(() => chart.blur());
    expect(queryDetails()).toBeNull();
  });
});

describe("Size vs. speed name label", () => {
  setupWeek(DESKTOP);

  const queryLabels = (section: HTMLElement) =>
    [...section.querySelectorAll(".recharts-scatter-symbol text")].map(
      (label) => label.textContent
    );

  it("names only the closest PHA on desktop", async () => {
    renderApp();
    const section = await findSection();
    await waitFor(() => expect(queryLabels(section)).toEqual(["(2019 YZ3)"]));
  });

  it("shows a long name in full beside a large object", async () => {
    // The narrowest desktop, with a tiny object that pushes the rest right
    await page.viewport(1024, 800);
    const week = weekWithSizes({ "(2013 UX2)": 0.4, "(2019 YZ3)": 4_500 });
    const name = "4179 Toutatis (1989 AC)";
    for (const neo of Object.values(week.near_earth_objects).flat()) {
      if (neo.name === "(2019 YZ3)") neo.name = name;
    }
    mockFeed(week);
    renderApp();
    const section = await findSection();
    await findPoints(section);

    expectInside(
      within(section).getByText(name),
      section.querySelector(".recharts-surface")!
    );
  });

  it("isn't there on mobile", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    const section = await findSection();
    await findPhas(section);
    expect(queryLabels(section)).toEqual([]);
  });

  it("isn't there in a week without PHAs", async () => {
    mockFeed(
      weekWith((neo) => ({ ...neo, is_potentially_hazardous_asteroid: false }))
    );
    renderApp();
    const section = await findSection();
    await findPoints(section);
    expect(queryLabels(section)).toEqual([]);
  });
});

vi.mock("@/lib/analytics", { spy: true });

describe("Size vs. speed analytics", () => {
  setupWeek(DESKTOP);

  it("tracks every click and only the first hover", async () => {
    const trackEvent = vi.mocked(analytics.trackEvent).mockClear();
    renderApp();
    const section = await findSection();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x, y);
    tap(section, x, y);

    const interactions = trackEvent.mock.calls
      .filter(([event]) => event === "chart_interaction")
      .map(([, properties]) => properties);
    const chart = { chart_type: "size_velocity_scatter" };
    expect(interactions).toEqual([
      { ...chart, interaction_type: "hover" },
      { ...chart, interaction_type: "click" },
      { ...chart, interaction_type: "click" },
    ]);
  });
});
