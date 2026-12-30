import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { getAsteroidCountsByDate } from "@/lib/transformers/transformers";
import { DESKTOP, MOBILE } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import { axisLabels, findChart } from "@/test/charts";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { renderSection } from "@/test/section";

import { ApproachBarChart } from "./approach-bar-chart";

const week = getAsteroidCountsByDate(mockNeoWeekResponse);

/** Renders the chart, and returns its card */
const renderChart = (data = week) => {
  renderSection(<ApproachBarChart data={data} />, { isHalfWidth: true });
  return screen.getByRole("region", { name: "Approaches per day" });
};

const chart = (section: HTMLElement) =>
  section.querySelector<HTMLElement>(".recharts-wrapper")!;

/** Moves the mouse over one of the week's 7 days, counted from 0 */
const hoverDay = async (section: HTMLElement, day: number) => {
  const target = await findChart(section);
  const plot = section
    .querySelector(".recharts-cartesian-grid")!
    .getBoundingClientRect();
  fireEvent.mouseMove(target, {
    clientX: plot.left + ((day + 0.5) * plot.width) / 7,
    clientY: plot.top + plot.height / 2,
  });
};

const queryTooltip = (section: HTMLElement) => {
  const tooltip = section.querySelector<HTMLElement>(
    ".recharts-tooltip-wrapper"
  );
  return tooltip && getComputedStyle(tooltip).visibility === "visible"
    ? tooltip
    : null;
};

const findTooltip = (section: HTMLElement, day: string) =>
  waitFor(() => {
    const tooltip = queryTooltip(section);
    expect(tooltip).toHaveTextContent(day);
    return tooltip!;
  });

/** Waits for the tooltip to finish moving */
const expectInFull = (tooltip: HTMLElement, section: HTMLElement) =>
  waitFor(() => {
    const box = tooltip.getBoundingClientRect();
    const card = section.getBoundingClientRect();
    expect(tooltip.getAnimations()).toEqual([]);
    expect(box.width).toBeGreaterThan(0);
    expect(box.left).toBeGreaterThanOrEqual(card.left);
    expect(box.right).toBeLessThanOrEqual(card.right);
  });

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

  it("gives the average and the peak day in the header", () => {
    const section = renderChart();

    // 40 objects over 7 days
    expect(within(section).getByText(/^avg/)).toHaveTextContent(
      "avg 5.7 / day · peak Dec 23 (8)"
    );
  });

  it("names PHAs, other objects and the average in a legend", () => {
    const section = renderChart();

    expect(
      within(section).getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other", "Daily average"]);
    expect(section).not.toHaveTextContent(/safe|non-hazardous/i);
  });

  it("draws PHAs in amber, other objects in teal-grey and a dashed average", async () => {
    const section = renderChart();
    const fills = () =>
      [...section.querySelectorAll(".recharts-bar-rectangle path")].map(
        (bar) => getComputedStyle(bar).fill
      );

    // 7 days with other objects, and 3 days with a PHA
    await waitFor(() => expect(fills()).toHaveLength(10));
    expect(fills().filter((f) => f === "rgb(94, 138, 150)")).toHaveLength(7);
    expect(fills().filter((f) => f === "rgb(245, 166, 35)")).toHaveLength(3);

    const average = section.querySelector(".recharts-reference-line line")!;
    expect(getComputedStyle(average).strokeDasharray).not.toBe("none");
  });

  it("labels every day", async () => {
    const section = renderChart();

    await waitFor(() => expect(axisLabels(section, "xAxis")).toEqual(days));
  });

  it("labels UTC days, also in a time zone west of UTC", async () => {
    await setTimeZone("America/Los_Angeles");
    const section = renderChart();

    await waitFor(() => expect(axisLabels(section, "xAxis")).toEqual(days));
  });

  it("counts in whole numbers when there are few objects", async () => {
    const section = renderChart(
      week.map(({ date }) => ({ date, phas: 0, others: 1, total: 1 }))
    );
    const ticks = () => axisLabels(section, "yAxis");

    await waitFor(() => expect(ticks()).not.toHaveLength(0));
    expect(ticks().filter((tick) => !/^\d+$/.test(tick!))).toEqual([]);
  });

  it("says so when there are no objects", () => {
    expect(renderChart([])).toHaveTextContent(
      "No objects pass near Earth this week"
    );
  });

  it("has a tooltip that shows in full on the first and last day", async () => {
    const section = renderChart();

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
    const section = renderChart();

    await hoverDay(section, 0);
    await findTooltip(section, "Mon, Dec 21");
    fireEvent.click(chart(section));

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
      const section = renderChart();
      await hoverDay(section, 6);
      await expectInFull(await findTooltip(section, "Sun, Dec 27"), section);
      if (tooltip === "closed again") {
        fireEvent.mouseLeave(chart(section));
        await waitFor(() => expect(queryTooltip(section)).toBeNull());
      }

      await act(() => page.viewport(375, 800));
      await waitFor(() =>
        expect(chart(section).getBoundingClientRect().width).toBeLessThan(375)
      );

      await waitFor(() =>
        expect(document.documentElement.scrollWidth).toBe(375)
      );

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
    const section = renderChart();

    await waitFor(() =>
      expect(axisLabels(section, "xAxis")[0]).toBe("21. Dez.")
    );
  });
});
