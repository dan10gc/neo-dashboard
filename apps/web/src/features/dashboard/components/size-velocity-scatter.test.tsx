import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { getCloseApproaches } from "@/lib/transformers/transformers";
import type { UnitSystem } from "@/lib/units";
import { DESKTOP, MOBILE } from "@/test/app";
import { axisLabels, axisTicks, findChart } from "@/test/charts";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { renderSection } from "@/test/section";

import { SizeVelocityScatter } from "./size-velocity-scatter";

const AMBER = "rgb(245, 166, 35)";
const TEAL_GREY = "rgb(94, 138, 150)";

const week = getCloseApproaches(mockNeoWeekResponse);

/** The week with some objects' diameters changed, by name, in meters */
const weekWithSizes = (sizes: Record<string, number>) =>
  week.map((pass) => ({
    ...pass,
    diameter: sizes[pass.name] ?? pass.diameter,
  }));

/** Renders the chart, and returns its card */
const renderChart = (approaches = week, unitSystem?: UnitSystem) => {
  renderSection(<SizeVelocityScatter approaches={approaches} />, {
    isHalfWidth: true,
    unitSystem,
  });
  return screen.getByRole("region", { name: "Size vs. speed" });
};

const queryPoints = (section: HTMLElement) => [
  ...section.querySelectorAll<SVGElement>(
    ".recharts-scatter-symbol > :is(path, circle)"
  ),
];

const findPoints = async (section: HTMLElement, count = 40) => {
  await waitFor(() => expect(queryPoints(section)).toHaveLength(count), {
    timeout: 3_000,
  });
  await findChart(section);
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

const setupViewport = (viewport: readonly [number, number]) => {
  beforeEach(() => page.viewport(...viewport));

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });
};

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Size vs. speed on $layout", ({ viewport }) => {
  setupViewport(viewport);

  it("draws PHAs as amber diamonds and other objects as teal-grey circles", async () => {
    const points = await findPoints(renderChart());
    const drawn = points.map(
      (point) => `${point.tagName} ${getComputedStyle(point).fill}`
    );

    expect(drawn.filter((d) => d === `path ${AMBER}`)).toHaveLength(3);
    expect(drawn.filter((d) => d === `circle ${TEAL_GREY}`)).toHaveLength(37);
  });

  it("names both shapes in a legend", () => {
    const section = renderChart();

    expect(
      within(section).getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other"]);
    expect(section).not.toHaveTextContent(/safe|non-hazardous|largest|fastest/i);
  });

  it("has size steps from 10 m to 100 km that don't overlap", async () => {
    const section = renderChart();
    await findPoints(section);
    const steps = axisTicks(section, "xAxis");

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
    const section = renderChart(weekWithSizes(sizes));
    const points = await findPoints(section);

    for (const point of points) expectInside(point, plotOf(section));
  });

  it("keeps axis labels outside the plot", async () => {
    const section = renderChart();
    await findPoints(section);
    const plot = box(plotOf(section));

    for (const tick of axisTicks(section, "yAxis")) {
      expect(box(tick).right).toBeLessThanOrEqual(plot.left);
    }
    const captions = [
      ...axisTicks(section, "xAxis"),
      within(section).getByText("Speed, km/s ↑ · Diameter →"),
    ];
    for (const caption of captions) {
      expect(box(caption).top).toBeGreaterThanOrEqual(plot.bottom);
      expect(box(caption).right).toBeLessThanOrEqual(box(section).right);
    }
  });

  it("is about 280px tall", async () => {
    const section = renderChart();
    await findPoints(section);
    expect(box(section.querySelector(".recharts-wrapper")!).height).toBe(280);
  });

  it("says so when there are no objects", () => {
    expect(renderChart([])).toHaveTextContent(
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
  setupViewport(viewport);

  it("shows a PHA's name, size and speed as the table does", async () => {
    const section = renderChart();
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
    const section = renderChart(weekWithSizes({ "(2013 UX2)": 0.4 }));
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
    const section = renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x + 12, y + 12);

    const ring = center(within(section).getByTestId("selected-point"));
    expect(ring.x).toBeCloseTo(x, 0);
    expect(ring.y).toBeCloseTo(y, 0);
  });

  it("shows nothing for empty space, and closes there", async () => {
    const section = renderChart();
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
    const section = renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x, y);
    expect(queryDetails()).not.toBeNull();

    fireEvent.pointerUp(
      screen.getByRole("heading", { name: "Size vs. speed" })
    );

    expect(queryDetails()).toBeNull();
  });
});

// The steps in issue #103
describe("Size vs. speed when the screen gets narrower", () => {
  setupViewport(DESKTOP);

  it.each([
    { details: "open", from: 812 },
    { details: "closed again", from: 812 },
    { details: "open", from: 1280 },
    { details: "closed again", from: 1280 },
  ])(
    "doesn't scroll sideways from $from px with the details $details",
    async ({ details, from }) => {
      // The largest object, at the right edge
      const approaches = weekWithSizes({ "33342 (1998 WT24)": 90_000 });
      await page.viewport(from, 800);
      const section = renderChart(approaches);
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

describe.each([
  { layout: "desktop", viewport: DESKTOP, stepsWithTinyObject: 5 },
  // Too little room for every step
  { layout: "mobile", viewport: MOBILE, stepsWithTinyObject: 3 },
])(
  "Size vs. speed in imperial on $layout",
  ({ viewport, stepsWithTinyObject }) => {
    setupViewport(viewport);

    it("changes the axes, the caption and the details", async () => {
      const section = renderChart(week, "imperial");
      const { x, y } = center((await findPhas(section))[2]);
      tap(section, x, y);

      expect(axisLabels(section, "xAxis")).toEqual([
        "100 ft", "1,000 ft", "1 mi", "10 mi", "50 mi",
      ]);
      expect(axisLabels(section, "yAxis")).toEqual(["0", "5", "10", "15", "20"]);
      expect(section).toHaveTextContent("Speed, mi/s ↑");
      expect(queryDetails()).toHaveTextContent(
        /^33342 \(1998 WT24\)Diameter: (\d,\d{3} ft|\d\.\d mi)Speed: 7\.6 mi\/s/
      );
      expect(section).not.toHaveTextContent(/\d (m|km)\b|km\/s/);
    });

    it.each<{ week: string; sizes: Record<string, number>; steps: number }>([
      { week: "a normal week", sizes: {}, steps: 5 },
      {
        week: "a week with a tiny object",
        sizes: { "(2013 UX2)": 0.4 },
        steps: stepsWithTinyObject,
      },
    ])("has size steps that don't overlap in $week", async ({ sizes, steps }) => {
      const section = renderChart(weekWithSizes(sizes), "imperial");
      await findPoints(section);

      const boxes = axisTicks(section, "xAxis").map(box);
      expect(boxes).toHaveLength(steps);
      boxes.slice(1).forEach(({ left }, i) => {
        expect(left).toBeGreaterThan(boxes[i].right);
      });
    });
  }
);

describe("Size vs. speed by keyboard", () => {
  setupViewport(DESKTOP);

  it("goes through the objects by size with the arrow keys", async () => {
    const section = renderChart();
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
  setupViewport(DESKTOP);

  const queryLabels = (section: HTMLElement) =>
    [...section.querySelectorAll(".recharts-scatter-symbol text")].map(
      (label) => label.textContent
    );

  it("names only the closest PHA on desktop", async () => {
    const section = renderChart();
    await waitFor(() => expect(queryLabels(section)).toEqual(["(2019 YZ3)"]));
  });

  it("shows a long name in full beside a large object", async () => {
    // The narrowest desktop, with a tiny object that pushes the rest right
    await page.viewport(1024, 800);
    const name = "4179 Toutatis (1989 AC)";
    const section = renderChart(
      weekWithSizes({ "(2013 UX2)": 0.4, "(2019 YZ3)": 4_500 }).map((pass) =>
        pass.name === "(2019 YZ3)" ? { ...pass, name } : pass
      )
    );
    await findPoints(section);

    expectInside(
      within(section).getByText(name),
      section.querySelector(".recharts-surface")!
    );
  });

  it("isn't there on mobile", async () => {
    await page.viewport(...MOBILE);
    const section = renderChart();
    await findPhas(section);
    expect(queryLabels(section)).toEqual([]);
  });

  it("isn't there in a week without PHAs", async () => {
    const section = renderChart(
      week.map((pass) => ({ ...pass, isPha: false, isClosestPha: false }))
    );
    await findPoints(section);
    expect(queryLabels(section)).toEqual([]);
  });
});

describe("Size vs. speed analytics", () => {
  setupViewport(DESKTOP);

  it("sends none", async () => {
    const capture = vi.spyOn(posthog, "capture");
    const section = renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    tap(section, x, y);
    expect(queryDetails()).not.toBeNull();

    expect(capture).not.toHaveBeenCalled();
  });
});
