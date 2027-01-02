import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";


import { getAsteroidCountsByDate } from "@/lib/transformers/transformers";
import { DESKTOP, MOBILE } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import { axisLabels, findChart } from "@/test/charts";
import { fire } from "@/test/events";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { box } from "@/test/locators";
import { renderSection } from "@/test/section";

import { ApproachBarChart } from "./approach-bar-chart";

const week = getAsteroidCountsByDate(mockNeoWeekResponse);

/** Renders the chart, and returns its card */
const renderChart = async (data = week) => {
  await renderSection(<ApproachBarChart data={data} />, { isHalfWidth: true });
  return page.getByRole("region", { name: "Approaches per day" });
};

const chart = (section: Locator) =>
  section.element().querySelector<HTMLElement>(".recharts-wrapper")!;

/** Moves the mouse over one of the week's 7 days, counted from 0 */
const hoverDay = async (section: Locator, day: number) => {
  const target = await findChart(section);
  const plot = box(
    section.element().querySelector(".recharts-cartesian-grid")!
  );
  await fire(target, "mousemove", {
    clientX: plot.left + ((day + 0.5) * plot.width) / 7,
    clientY: plot.top + plot.height / 2,
  });
};

const queryTooltip = (section: Locator) => {
  const tooltip = section
    .element()
    .querySelector<HTMLElement>(".recharts-tooltip-wrapper");
  return tooltip && getComputedStyle(tooltip).visibility === "visible"
    ? tooltip
    : null;
};

const findTooltip = async (section: Locator, day: string) => {
  await expect.poll(() => queryTooltip(section)?.textContent).toContain(day);
  return queryTooltip(section)!;
};

/** Waits for the tooltip to finish moving */
const expectInFull = async (tooltip: HTMLElement, section: Locator) => {
  await expect.poll(() => tooltip.getAnimations()).toEqual([]);
  await expect.poll(() => box(tooltip).width).toBeGreaterThan(0);
  const card = box(section);
  await expect.poll(() => box(tooltip).left).toBeGreaterThanOrEqual(card.left);
  await expect.poll(() => box(tooltip).right).toBeLessThanOrEqual(card.right);
};

describe.each([
  {
    layout: "desktop",
    viewport: DESKTOP,
    days: [
      "Dec 21", "Dec 22", "Dec 23", "Dec 24", "Dec 25", "Dec 26", "Dec 27",
    ],
  },
  {
    layout: "mobile",
    viewport: MOBILE,
    days: ["21", "22", "23", "24", "25", "26", "27"],
  },
])("Approaches per day on $layout", ({ viewport, days }) => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await page.viewport(...viewport);
    await setLanguage("en-US");
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("gives the average and the peak day in the header", async () => {
    const section = await renderChart();

    // 40 objects over 7 days
    await expect
      .element(section.getByText(/^avg/))
      .toHaveTextContent("avg 5.7 / day · peak Dec 23 (8)");
  });

  it("names PHAs, other objects and the average in a legend", async () => {
    const section = await renderChart();

    expect(
      section
        .getByRole("listitem")
        .elements()
        .map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other", "Daily average"]);
    await expect.element(section).not.toHaveTextContent(/safe|non-hazardous/i);
  });

  it("draws PHAs in amber, other objects in teal-grey and a dashed average", async () => {
    const section = await renderChart();
    const fills = () =>
      [
        ...section.element().querySelectorAll(".recharts-bar-rectangle path"),
      ].map((bar) => getComputedStyle(bar).fill);

    // 7 days with other objects, and 3 days with a PHA
    await expect.poll(() => fills()).toHaveLength(10);
    expect(fills().filter((f) => f === "rgb(94, 138, 150)")).toHaveLength(7);
    expect(fills().filter((f) => f === "rgb(245, 166, 35)")).toHaveLength(3);

    const average = section
      .element()
      .querySelector(".recharts-reference-line line")!;
    expect(getComputedStyle(average).strokeDasharray).not.toBe("none");
  });

  it("labels every day", async () => {
    const section = await renderChart();

    await expect.poll(() => axisLabels(section, "xAxis")).toEqual(days);
  });

  it("labels UTC days, also in a time zone west of UTC", async () => {
    await setTimeZone("America/Los_Angeles");
    const section = await renderChart();

    await expect.poll(() => axisLabels(section, "xAxis")).toEqual(days);
  });

  it("counts in whole numbers when there are few objects", async () => {
    const section = await renderChart(
      week.map(({ date }) => ({ date, phas: 0, others: 1, total: 1 }))
    );
    const ticks = () => axisLabels(section, "yAxis");

    await expect.poll(() => ticks()).not.toHaveLength(0);
    expect(ticks().filter((tick) => !/^\d+$/.test(tick))).toEqual([]);
  });

  it("says so when there are no objects", async () => {
    await expect
      .element(await renderChart([]))
      .toHaveTextContent("No objects pass near Earth this week");
  });

  it("has a tooltip that shows in full on the first and last day", async () => {
    const section = await renderChart();

    await hoverDay(section, 0);
    const first = await findTooltip(section, "Mon, Dec 21");
    expect(first).toHaveTextContent("Other: 7");
    expect(first).toHaveTextContent("Potentially hazardous: 0");
    await expectInFull(first, section);

    await hoverDay(section, 6);
    await expectInFull(await findTooltip(section, "Sun, Dec 27"), section);
  });

  it("sends no analytics", async () => {
    const capture = vi.spyOn(posthog, "capture");
    const section = await renderChart();

    await hoverDay(section, 0);
    await findTooltip(section, "Mon, Dec 21");
    await userEvent.click(chart(section));

    expect(capture).not.toHaveBeenCalled();
  });
});

// The steps in issue #103
describe("Approaches per day when the screen gets narrower", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(() => setLanguage("en-US"));

  afterEach(() => page.viewport(414, 896));

  it.each([
    { tooltip: "open", from: 812 },
    { tooltip: "closed again", from: 812 },
    { tooltip: "open", from: 1280 },
    { tooltip: "closed again", from: 1280 },
  ])(
    "doesn't scroll sideways from $from px with the tooltip $tooltip",
    async ({ tooltip, from }) => {
      await page.viewport(from, 800);
      const section = await renderChart();
      await hoverDay(section, 6);
      await expectInFull(await findTooltip(section, "Sun, Dec 27"), section);
      if (tooltip === "closed again") {
        await fire(chart(section), "mouseout", {
          relatedTarget: document.body,
        });
        await expect.poll(() => queryTooltip(section)).toBeNull();
      }

      await page.viewport(375, 800);
      await expect
        .poll(() => chart(section).getBoundingClientRect().width)
        .toBeLessThan(375);

      await expect.poll(() => document.documentElement.scrollWidth).toBe(375);

      // The tooltip still works at the new size
      await hoverDay(section, 6);
      await expectInFull(await findTooltip(section, "Sun, Dec 27"), section);
      expect(document.documentElement.scrollWidth).toBe(375);
    }
  );
});

describe("Approaches per day in another language", () => {
  resetBrowserSettingsAfterEach();

  afterEach(() => page.viewport(414, 896));

  it("writes dates in the browser's language", async () => {
    await page.viewport(...DESKTOP);
    await setLanguage("de-DE");
    const section = await renderChart();

    await expect.poll(() => axisLabels(section, "xAxis")[0]).toBe("21. Dez.");
  });
});
