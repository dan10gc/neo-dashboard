import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { mockNeoFeed, NASA_FEED_URL } from "@/test/mocks/neo-feed";

const findSection = () =>
  screen.findByRole("region", { name: "Approaches per day" });

const chart = (section: HTMLElement) =>
  section.querySelector<HTMLElement>(".recharts-wrapper")!;

/** Moves the mouse over one of the week's 7 days, counted from 0 */
const hoverDay = async (section: HTMLElement, day: number) => {
  await waitFor(() =>
    expect(section.querySelector(".recharts-cartesian-grid")).not.toBeNull()
  );
  const plot = section
    .querySelector(".recharts-cartesian-grid")!
    .getBoundingClientRect();
  fireEvent.mouseMove(chart(section), {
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
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await page.viewport(...viewport);
    await setLanguage("en-US");
    vi.useFakeTimers({
      now: new Date("2026-12-21T14:00:00Z"),
      toFake: ["Date"],
    });
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(() => page.viewport(414, 896));

  it("gives the average and the peak day in the header", async () => {
    renderApp();
    const section = await findSection();

    // 40 objects over 7 days
    expect(within(section).getByText(/^avg/)).toHaveTextContent(
      "avg 5.7 / day · peak Dec 23 (8)"
    );
  });

  it("names PHAs, other objects and the average in a legend", async () => {
    renderApp();
    const section = await findSection();

    expect(
      within(section).getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual(["Potentially hazardous", "Other", "Daily average"]);
    expect(section).not.toHaveTextContent(/safe|non-hazardous/i);
  });

  it("draws PHAs in amber, other objects in teal-grey and a dashed average", async () => {
    renderApp();
    const section = await findSection();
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
    renderApp();
    const section = await findSection();

    await waitFor(() =>
      expect(
        [
          ...section.querySelectorAll(
            ".recharts-xAxis .recharts-cartesian-axis-tick-value"
          ),
        ].map((tick) => tick.textContent)
      ).toEqual(days)
    );
  });

  it("counts in whole numbers when there are few objects", async () => {
    // One object a day
    worker.use(mockNeoFeed().handler);
    renderApp();
    const section = await findSection();
    const ticks = () =>
      [
        ...section.querySelectorAll(
          ".recharts-yAxis .recharts-cartesian-axis-tick-value"
        ),
      ].map((tick) => tick.textContent);

    await waitFor(() => expect(ticks()).not.toHaveLength(0));
    expect(ticks().filter((tick) => !/^\d+$/.test(tick!))).toEqual([]);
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
    const { width, height } = (
      await screen.findByTestId("approaches-per-day-skeleton")
    ).getBoundingClientRect();

    respond();
    const rect = (await findSection()).getBoundingClientRect();

    expect(rect.width).toBeCloseTo(width, 0);
    expect(rect.height).toBeCloseTo(height, 0);
  });

  it("has a tooltip that shows in full on the first and last day", async () => {
    renderApp();
    const section = await findSection();

    await hoverDay(section, 0);
    const first = await findTooltip(section, "Mon, Dec 21");
    expect(first).toHaveTextContent("Other: 7");
    expect(first).toHaveTextContent("Potentially hazardous: 0");
    await expectInFull(first, section);

    await hoverDay(section, 6);
    await expectInFull(await findTooltip(section, "Sun, Dec 27"), section);
  });
});

// The steps in issue #103
describe("Approaches per day when the screen gets narrower", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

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
      renderApp();
      const section = await findSection();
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
