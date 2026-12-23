import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import { refetchNeoData, setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";
import type { NeoFeedResponse } from "@/types/neo";

// 5 of the week's 40 objects have passed
const NOW = new Date("2026-12-21T14:00:00Z");

const respondWith = (response: NeoFeedResponse) =>
  worker.use(http.get(NASA_FEED_URL, () => HttpResponse.json(response)));

const weekWithoutPhas: NeoFeedResponse = {
  ...mockNeoWeekResponse,
  near_earth_objects: Object.fromEntries(
    Object.entries(mockNeoWeekResponse.near_earth_objects).map(
      ([date, objects]) => [
        date,
        objects.map((neo) => ({
          ...neo,
          is_potentially_hazardous_asteroid: false,
        })),
      ]
    )
  ),
};

const stopTime = (now = NOW) =>
  vi.useFakeTimers({ now, toFake: ["Date", "setInterval", "clearInterval"] });

const findSection = () =>
  screen.findByRole("region", { name: "Close approaches" });

const button = (name: string | RegExp) =>
  within(screen.getByRole("region", { name: "Close approaches" })).getByRole(
    "button",
    { name }
  );
const queryButton = (name: string | RegExp) =>
  within(screen.getByRole("region", { name: "Close approaches" })).queryByRole(
    "button",
    { name }
  );

/** The objects shown, in the desktop table or the mobile list */
const rows = () => {
  const section = within(
    screen.getByRole("region", { name: "Close approaches" })
  );
  return section.queryByRole("table")
    ? section.getAllByRole("row").slice(1)
    : section.queryAllByRole("listitem");
};
const names = () =>
  rows().map((row) => row.textContent?.match(/^(\d+ )?\([^)]+\)/)?.[0]);
const row = (name: string) =>
  rows().find((element) => element.textContent?.startsWith(name))!;

const NEXT_10 = [
  "(2019 MG2)", "(2014 YC)", "(2017 FZ2)", "(2020 AZ1)", "(2012 YK)",
  "(2000 FX13)", "(2016 LC2)", "208023 (1999 AQ10)", "(2016 SH35)", "(2003 YR1)",
];
const PHAS = ["208023 (1999 AQ10)", "33342 (1998 WT24)", "(2019 YZ3)"];

describe.each([
  { layout: "desktop", viewport: DESKTOP, next: NEXT_10 },
  { layout: "mobile", viewport: MOBILE, next: NEXT_10.slice(0, 3) },
])("Close approaches on $layout", ({ viewport, next }) => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await page.viewport(...viewport);
    await setLanguage("en-US");
    respondWith(mockNeoWeekResponse);
    stopTime();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("opens on the next upcoming passes, in date order", async () => {
    renderApp();
    await findSection();

    expect(names()).toEqual(next);
  });

  it("expands in place to the whole week, and back", async () => {
    renderApp();
    await findSection();

    fireEvent.click(button("Show all 40"));

    expect(rows()).toHaveLength(40);
    expect(names()[0]).toBe("(2015 XG352)");
    expect(names().at(-1)).toBe("(2020 AF2)");

    fireEvent.click(button("Show less"));
    expect(names()).toEqual(next);
  });

  it("keeps the rows in view after collapsing", async () => {
    renderApp();
    const section = await findSection();
    fireEvent.click(button("Show all 40"));
    button("Show less").scrollIntoView({ block: "center" });

    fireEvent.click(button("Show less"));

    const { top, bottom } = section.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(-1);
    expect(bottom).toBeLessThanOrEqual(viewport[1] + 1);
  });

  it("marks past passes as passed and counts down to the others, in UTC days", async () => {
    // Dec 23 22:23 in Los Angeles is already Dec 24 in UTC
    await setTimeZone("America/Los_Angeles");
    renderApp();
    await findSection();
    fireEvent.click(button("Show all 40"));

    expect(rows().filter((r) => /passed/.test(r.textContent!))).toHaveLength(5);
    expect(row("(2009 WQ6)")).toHaveTextContent(/Mon, Dec 21.*passed/);
    expect(row("(2019 MG2)")).toHaveTextContent(/Mon, Dec 21.*in 9 min/);
    expect(row("(2016 BU)")).toHaveTextContent(/Thu, Dec 24.*in 2 d 14 h/);
  });

  it("moves on when a pass happens while the page is open", async () => {
    renderApp();
    await findSection();

    act(() => vi.advanceTimersByTime(60_000));
    expect(row("(2019 MG2)")).toHaveTextContent("in 8 min");

    act(() => vi.advanceTimersByTime(8 * 60_000));
    expect(names()).toHaveLength(next.length);
    expect(names()[0]).toBe("(2014 YC)");
  });

  it('shows every PHA in the week while "PHA only" is on', async () => {
    // One of the three has passed
    vi.setSystemTime(new Date("2026-12-24T00:00:00Z"));
    renderApp();
    await findSection();
    const before = names();
    expect(button("PHA only")).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button("PHA only"));

    expect(button("PHA only")).toHaveAttribute("aria-pressed", "true");
    expect(names()).toEqual(PHAS);
    expect(row(PHAS[0])).toHaveTextContent("passed");
    expect(queryButton(/Show/)).not.toBeInTheDocument();

    fireEvent.click(button("PHA only"));
    expect(names()).toEqual(before);
  });

  it("says when the week has no PHAs", async () => {
    respondWith(weekWithoutPhas);
    renderApp();
    const section = await findSection();

    fireEvent.click(button("PHA only"));

    expect(section).toHaveTextContent(
      "No potentially hazardous asteroids this week"
    );
    expect(rows()).toEqual([]);
  });

  it("says when every pass has happened, and can still show them", async () => {
    vi.setSystemTime(new Date("2026-12-27T23:50:00Z"));
    renderApp();
    const section = await findSection();

    expect(section).toHaveTextContent("No more passes this week");
    fireEvent.click(button("Show all 40"));
    expect(rows()).toHaveLength(40);
  });

  it("has a clear message for a week without objects", async () => {
    respondWith({
      ...mockNeoWeekResponse,
      element_count: 0,
      near_earth_objects: {},
    });
    renderApp();
    const section = await findSection();

    expect(section).toHaveTextContent("No objects pass near Earth this week");
    expect(within(section).queryAllByRole("button")).toEqual([]);
  });

  it('hides "Show all" when every object is already showing', async () => {
    const [firstDay] = Object.entries(mockNeoWeekResponse.near_earth_objects)
      .filter(([date]) => date === "2026-12-22");
    respondWith({
      ...mockNeoWeekResponse,
      near_earth_objects: { [firstDay[0]]: firstDay[1].slice(0, 3) },
    });
    renderApp();
    await findSection();

    expect(rows()).toHaveLength(3);
    expect(queryButton(/Show/)).not.toBeInTheDocument();
  });

  it("labels objects PHA or Other, never Safe or Hazardous", async () => {
    renderApp();
    const section = await findSection();
    fireEvent.click(button("Show all 40"));

    expect(row("(2019 YZ3)")).toHaveTextContent("◆ PHA");
    expect(row("(2020 AZ1)")).toHaveTextContent("● Other");
    expect(section).not.toHaveTextContent(/safe|hazardous/i);
  });

  it("highlights the closest PHA's distance only", async () => {
    renderApp();
    await findSection();
    fireEvent.click(button("Show all 40"));

    const color = (name: string, distance: string) =>
      getComputedStyle(within(row(name)).getByText(distance)).color;
    const highlight = color("(2019 YZ3)", "22.8 LD");

    expect(highlight).toBe("rgb(245, 166, 35)");
    // Closer, but not a PHA
    expect(color("(2020 AZ1)", "22.3 LD")).not.toBe(highlight);
    // A PHA, but further away
    expect(color("33342 (1998 WT24)", "39.4 LD")).not.toBe(highlight);
  });

  it("shows distance in LD, size and speed in km/s", async () => {
    renderApp();
    await findSection();
    fireEvent.click(button("Show all 40"));

    expect(row("33342 (1998 WT24)")).toHaveTextContent("39.4 LD");
    expect(row("33342 (1998 WT24)")).toHaveTextContent("1.5 km");
    expect(row("33342 (1998 WT24)")).toHaveTextContent("12.2 km/s");
    expect(row("(2019 YZ3)")).toHaveTextContent("334 m");
  });

  describe("the PHA explanation", () => {
    const EXPLANATION = /140 m or larger/;
    const findExplanation = () =>
      screen.findByRole("tooltip", { name: EXPLANATION });
    const chip = () => within(row(PHAS[0])).getByRole("button", { name: "PHA" });

    const renderPhas = async () => {
      renderApp();
      await findSection();
      fireEvent.click(button("PHA only"));
    };

    it("opens on hover", async () => {
      await renderPhas();
      await userEvent.hover(chip());
      expect(await findExplanation()).toBeInTheDocument();
    });

    it("opens on keyboard focus and closes with Escape", async () => {
      await renderPhas();
      act(() => button("PHA only").focus());
      await userEvent.keyboard("{Tab}");
      expect(chip()).toHaveFocus();
      expect(await findExplanation()).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      );
    });

    it("stays open when keyboard focus scrolls the chip into view", async () => {
      renderApp();
      await findSection();
      fireEvent.click(button("Show all 40"));
      window.scrollTo(0, 0);
      act(() => button("PHA only").focus({ preventScroll: true }));
      expect(chip().getBoundingClientRect().top).toBeGreaterThan(viewport[1]);

      await userEvent.keyboard("{Tab}");
      expect(chip()).toHaveFocus();
      await findExplanation();
      // Long enough for the scroll event to arrive
      await act(() => new Promise((done) => setTimeout(done, 200)));

      expect(window.scrollY).toBeGreaterThan(0);
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
    });

    it("opens on tap and closes on a tap elsewhere", async () => {
      await renderPhas();
      const tap = (element: Element) => {
        fireEvent.pointerDown(element, { pointerType: "touch" });
        fireEvent.pointerUp(element, { pointerType: "touch" });
        fireEvent.click(element);
      };

      tap(chip());
      expect(await findExplanation()).toBeInTheDocument();

      // Radix starts listening for outside taps a moment after it opens
      await act(() => new Promise((done) => setTimeout(done, 50)));
      tap(screen.getByRole("heading", { name: "Close approaches" }));
      await waitFor(() =>
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      );
    });
  });

  it("keeps the filter and the expanded rows after a refresh", async () => {
    const { queryClient } = renderApp();
    await findSection();
    fireEvent.click(button("Show all 40"));
    fireEvent.click(button("PHA only"));

    await refetchNeoData(queryClient);
    expect(names()).toEqual(PHAS);

    fireEvent.click(button("PHA only"));
    expect(rows()).toHaveLength(40);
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
      await screen.findByTestId("close-approaches-skeleton")
    ).getBoundingClientRect();

    respond();
    const rect = (await findSection()).getBoundingClientRect();

    expect(rect.width).toBeCloseTo(width, 0);
    expect(rect.height).toBeCloseTo(height, 0);
  });

  it("fits the page's width with every object showing", async () => {
    renderApp();
    await findSection();
    fireEvent.click(button("Show all 40"));

    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
  });

  it("replaces the carousel and the catalog", async () => {
    renderApp();
    await findSection();

    expect(screen.queryByText("Asteroid Catalog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next approach" })
    ).not.toBeInTheDocument();
  });
});

describe("Close approaches layout", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    respondWith(mockNeoWeekResponse);
    stopTime();
  });

  afterEach(() => page.viewport(414, 896));

  it("is a table on desktop, with AU, UTC and right-aligned numbers", async () => {
    await page.viewport(...DESKTOP);
    renderApp();
    const section = await findSection();

    expect(
      within(section).getAllByRole("columnheader").map((h) => h.textContent)
    ).toEqual([
      "Object", "Type", "Closest approach UTC", "Distance", "Diameter", "Speed",
    ]);
    expect(row("(2020 AZ1)")).toHaveTextContent("0.0573 AU");
    const cells = within(row("(2020 AZ1)")).getAllByRole("cell");
    expect(
      cells.map((cell) => getComputedStyle(cell).textAlign === "right")
    ).toEqual([false, false, true, true, true]);

    expect(section).toHaveTextContent("sorted by date · 40 objects");
    fireEvent.click(button("PHA only"));
    expect(section).toHaveTextContent("sorted by date · 3 of 40 objects");
  });

  it("is a list on mobile, without AU", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    const section = await findSection();

    expect(within(section).queryByRole("table")).not.toBeInTheDocument();
    expect(within(section).getAllByRole("listitem")).toHaveLength(3);
    expect(section).not.toHaveTextContent("AU");
    expect(section).toHaveTextContent("UTC");
  });

  it("changes when the screen is rotated or resized", async () => {
    await page.viewport(...DESKTOP);
    renderApp();
    await findSection();

    await act(() => page.viewport(...MOBILE));
    await waitFor(() => expect(names()).toEqual(NEXT_10.slice(0, 3)));
  });
});
