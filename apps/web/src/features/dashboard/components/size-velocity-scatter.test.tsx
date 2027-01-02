import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page } from "vitest/browser";


import { getCloseApproaches } from "@/lib/transformers/transformers";
import type { UnitSystem } from "@/lib/units";
import { DESKTOP, MOBILE } from "@/test/app";
import { axisLabels, axisTicks, findChart } from "@/test/charts";
import { fire } from "@/test/events";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { box } from "@/test/locators";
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
const renderChart = async (approaches = week, unitSystem?: UnitSystem) => {
  await renderSection(<SizeVelocityScatter approaches={approaches} />, {
    isHalfWidth: true,
    unitSystem,
  });
  return page.getByRole("region", { name: "Size vs. speed" });
};

const queryPoints = (section: Locator) => [
  ...section
    .element()
    .querySelectorAll<SVGElement>(
      ".recharts-scatter-symbol > :is(path, circle)"
    ),
];

const findPoints = async (section: Locator, count = 40) => {
  await expect.poll(() => queryPoints(section)).toHaveLength(count);
  await findChart(section);
  return queryPoints(section);
};


const plotOf = (section: Locator) =>
  section.element().querySelector(".recharts-cartesian-grid")!;

const expectInside = (inner: Element | Locator, outer: Element | Locator) => {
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
    const points = await findPoints(await renderChart());
    const drawn = points.map(
      (point) => `${point.tagName} ${getComputedStyle(point).fill}`
    );

    expect(drawn.filter((d) => d === `path ${AMBER}`)).toHaveLength(3);
    expect(drawn.filter((d) => d === `circle ${TEAL_GREY}`)).toHaveLength(37);
  });

  it("names both shapes in a legend", async () => {
    const section = await renderChart();

    expect(
      section
        .getByRole("listitem")
        .elements()
        .map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other"]);
    await expect
      .element(section)
      .not.toHaveTextContent(/safe|non-hazardous|largest|fastest/i);
  });

  it("has size steps from 10 m to 100 km that don't overlap", async () => {
    const section = await renderChart();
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
    const section = await renderChart(weekWithSizes(sizes));
    const points = await findPoints(section);

    for (const point of points) expectInside(point, plotOf(section));
  });

  it("keeps axis labels outside the plot", async () => {
    const section = await renderChart();
    await findPoints(section);
    const plot = box(plotOf(section));

    for (const tick of axisTicks(section, "yAxis")) {
      expect(box(tick).right).toBeLessThanOrEqual(plot.left);
    }
    const captions = [
      ...axisTicks(section, "xAxis"),
      section.getByText("Speed, km/s ↑ · Diameter →"),
    ];
    for (const caption of captions) {
      expect(box(caption).top).toBeGreaterThanOrEqual(plot.bottom);
      expect(box(caption).right).toBeLessThanOrEqual(box(section).right);
    }
  });

  it("is about 280px tall", async () => {
    const section = await renderChart();
    await findPoints(section);
    expect(
      box(section.element().querySelector(".recharts-wrapper")!).height
    ).toBe(280);
  });

  it("says so when there are no objects", async () => {
    await expect
      .element(await renderChart([]))
      .toHaveTextContent("No objects pass near Earth this week");
  });
});

const center = (element: Element | Locator) => {
  const { left, top, width, height } = box(element);
  return { x: left + width / 2, y: top + height / 2 };
};

/** Moves the mouse near a point, then clicks, as a tap does */
const tap = async (section: Locator, x: number, y: number) => {
  const target = section.element().querySelector(".recharts-wrapper")!;
  const at = { clientX: x, clientY: y };
  await fire(target, "pointerup", at);
  await fire(target, "mousemove", at);
  await fire(target, "click", at);
};

const tooltip = () => page.getByRole("tooltip");

/** The diamonds, from smallest to largest: (2019 YZ3), 208023 and 33342 */
const findPhas = async (section: Locator) =>
  (await findPoints(section))
    .filter((point) => point.tagName === "path")
    .sort((a, b) => box(a).left - box(b).left);

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Size vs. speed details on $layout", ({ viewport }) => {
  setupViewport(viewport);

  it("shows a PHA's name, size and speed as the table does", async () => {
    const section = await renderChart();
    const { x, y } = center((await findPhas(section))[2]);

    // Near the point, not on it
    await tap(section, x + 12, y + 12);

    await expect
      .element(tooltip())
      .toHaveTextContent(
        "33342 (1998 WT24)Diameter: 1.5 kmSpeed: 12.2 km/s◆ Potentially hazardous"
      );
    expectInside(tooltip(), section);
  });

  it("rounds an object's size down, as the table does", async () => {
    // Alone in the corner, so it is the nearest point
    const section = await renderChart(weekWithSizes({ "(2013 UX2)": 0.4 }));
    const [first] = (await findPoints(section)).sort(
      (a, b) => box(a).left - box(b).left
    );
    const { x, y } = center(first);

    await tap(section, x, y);

    await expect
      .element(tooltip())
      .toHaveTextContent("(2013 UX2)Diameter: <1 mSpeed: 3.0 km/s● Other");
    expectInside(tooltip(), section);
  });

  it("highlights the point it picked", async () => {
    const section = await renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    await tap(section, x + 12, y + 12);

    const ring = center(section.getByTestId("selected-point"));
    expect(ring.x).toBeCloseTo(x, 0);
    expect(ring.y).toBeCloseTo(y, 0);
  });

  it("shows nothing for empty space, and closes there", async () => {
    const section = await renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    const plot = box(plotOf(section));

    await tap(section, plot.right - 5, plot.top + 5);
    await expect.element(tooltip()).not.toBeInTheDocument();

    await tap(section, x, y);
    await expect.element(tooltip()).toBeInTheDocument();
    await tap(section, plot.right - 5, plot.top + 5);
    await expect.element(tooltip()).not.toBeInTheDocument();
  });

  it("stays open until there is a tap outside the chart", async () => {
    const section = await renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    await tap(section, x, y);
    await expect.element(tooltip()).toBeInTheDocument();

    await fire(
      page.getByRole("heading", { name: "Size vs. speed" }),
      "pointerup"
    );

    await expect.element(tooltip()).not.toBeInTheDocument();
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
      const section = await renderChart(approaches);
      const before = center((await findPhas(section))[2]);
      await tap(section, before.x, before.y);
      expectInside(tooltip(), section);
      if (details === "closed again") {
        await fire(
          section.element().querySelector(".recharts-wrapper")!,
          "mouseout",
          { relatedTarget: document.body }
        );
        await fire(document.body, "pointerup");
        await expect.element(tooltip()).not.toBeInTheDocument();
      }

      await page.viewport(375, 800);
      await expect
        .poll(
          () => box(section.element().querySelector(".recharts-wrapper")!).width
        )
        .toBeLessThan(375);
      await expect.poll(() => document.documentElement.scrollWidth).toBe(375);
      await expect.element(tooltip()).not.toBeInTheDocument();

      // The details still work at the new size
      const after = center((await findPhas(section))[2]);
      await tap(section, after.x, after.y);
      expectInside(tooltip(), section);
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
      const section = await renderChart(week, "imperial");
      const { x, y } = center((await findPhas(section))[2]);
      await tap(section, x, y);

      expect(axisLabels(section, "xAxis")).toEqual([
        "100 ft", "1,000 ft", "1 mi", "10 mi", "50 mi",
      ]);
      expect(axisLabels(section, "yAxis")).toEqual(["0", "5", "10", "15", "20"]);
      await expect.element(section).toHaveTextContent("Speed, mi/s ↑");
      await expect
        .element(tooltip())
        .toHaveTextContent(
          /^33342 \(1998 WT24\)Diameter: (\d,\d{3} ft|\d\.\d mi)Speed: 7\.6 mi\/s/
        );
      await expect.element(section).not.toHaveTextContent(/\d (m|km)\b|km\/s/);
    });

    it.each<{ week: string; sizes: Record<string, number>; steps: number }>([
      { week: "a normal week", sizes: {}, steps: 5 },
      {
        week: "a week with a tiny object",
        sizes: { "(2013 UX2)": 0.4 },
        steps: stepsWithTinyObject,
      },
    ])(
      "has size steps that don't overlap in $week",
      async ({ sizes, steps }) => {
        const section = await renderChart(weekWithSizes(sizes), "imperial");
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
    const section = await renderChart();
    await findPoints(section);
    const chart = section.getByRole("application", {
      name: /arrow keys/,
    });
    chart.element().focus();
    await expect.element(chart).toHaveFocus();
    await expect.element(tooltip()).not.toBeInTheDocument();

    // The largest object is last
    await fire(chart, "keydown", { key: "ArrowLeft" });
    await expect.element(tooltip()).toHaveTextContent("33342 (1998 WT24)");
    await fire(chart, "keydown", { key: "ArrowLeft" });
    await expect.element(tooltip()).toHaveTextContent("(2000 FX13)");
    await fire(chart, "keydown", { key: "ArrowRight" });
    await expect.element(tooltip()).toHaveTextContent("33342 (1998 WT24)");
    // From the last to the first
    await fire(chart, "keydown", { key: "ArrowRight" });
    await expect.element(tooltip()).toHaveTextContent("Diameter: 8 m");

    await fire(chart, "keydown", { key: "Escape" });
    await expect.element(tooltip()).not.toBeInTheDocument();
    await fire(chart, "keydown", { key: "ArrowRight" });
    await expect.element(tooltip()).toBeInTheDocument();
    chart.element().blur();
    await expect.element(tooltip()).not.toBeInTheDocument();
  });
});

describe("Size vs. speed name label", () => {
  setupViewport(DESKTOP);

  const queryLabels = (section: Locator) =>
    [
      ...section.element().querySelectorAll(".recharts-scatter-symbol text"),
    ].map((label) => label.textContent);

  it("names only the closest PHA on desktop", async () => {
    const section = await renderChart();
    await expect.poll(() => queryLabels(section)).toEqual(["(2019 YZ3)"]);
  });

  it("shows a long name in full beside a large object", async () => {
    // The narrowest desktop, with a tiny object that pushes the rest right
    await page.viewport(1024, 800);
    const name = "4179 Toutatis (1989 AC)";
    const section = await renderChart(
      weekWithSizes({ "(2013 UX2)": 0.4, "(2019 YZ3)": 4_500 }).map((pass) =>
        pass.name === "(2019 YZ3)" ? { ...pass, name } : pass
      )
    );
    await findPoints(section);

    expectInside(
      section.getByText(name),
      section.element().querySelector(".recharts-surface")!
    );
  });

  it("isn't there on mobile", async () => {
    await page.viewport(...MOBILE);
    const section = await renderChart();
    await findPhas(section);
    expect(queryLabels(section)).toEqual([]);
  });

  it("isn't there in a week without PHAs", async () => {
    const section = await renderChart(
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
    const section = await renderChart();
    const { x, y } = center((await findPhas(section))[2]);
    await tap(section, x, y);
    await expect.element(tooltip()).toBeInTheDocument();

    expect(capture).not.toHaveBeenCalled();
  });
});
