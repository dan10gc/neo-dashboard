import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import {
  type CloseApproach,
  getCloseApproaches,
} from "@/lib/transformers/transformers";
import { DESKTOP, MOBILE } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import { act, fire } from "@/test/events";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { box, find } from "@/test/locators";
import { type SectionOptions, renderSection } from "@/test/section";

import { CloseApproaches } from "./close-approaches";

const week = getCloseApproaches(mockNeoWeekResponse);

// 5 of the week's 40 objects have passed
const NOW = new Date("2026-12-21T14:00:00Z");

const weekWithoutPhas = week.map((pass) => ({
  ...pass,
  isPha: false,
  isClosestPha: false,
}));

const stopTime = (now = NOW) =>
  vi.useFakeTimers({ now, toFake: ["Date", "setInterval", "clearInterval"] });

const getSection = () => page.getByRole("region", { name: "Close approaches" });

/** Renders the table, and returns its card */
const renderTable = async (
  approaches: CloseApproach[] = week,
  options?: SectionOptions
) => {
  await renderSection(<CloseApproaches approaches={approaches} />, options);
  return getSection();
};

/** Renders the table with a screen of other content above and below it */
const renderTableInLongPage = async () => {
  await renderSection(
    <>
      <div className="h-screen" />
      <CloseApproaches approaches={week} />
      <div className="h-screen" />
    </>
  );
  return getSection();
};

const button = (name: string | RegExp) =>
  getSection().getByRole("button", { name });

/** The objects shown, in the desktop table or the mobile list */
const rows = () => {
  const section = getSection();
  return section.getByRole("table").query()
    ? section.getByRole("row").filter({ has: page.getByCss("td") })
    : section.getByRole("listitem");
};
const names = () =>
  rows()
    .elements()
    .map((row) => row.textContent?.match(/^(\d+ )?\([^)]+\)/)?.[0]);
const row = (name: string) => rows().filter({ hasText: name });

const NEXT_10 = [
  "(2019 MG2)", "(2014 YC)", "(2017 FZ2)", "(2020 AZ1)", "(2012 YK)",
  "(2000 FX13)", "(2016 LC2)", "208023 (1999 AQ10)", "(2016 SH35)", "(2003 YR1)",
];
const PHAS = ["208023 (1999 AQ10)", "33342 (1998 WT24)", "(2019 YZ3)"];

describe.each([
  { layout: "desktop", viewport: DESKTOP, next: NEXT_10 },
  { layout: "mobile", viewport: MOBILE, next: NEXT_10.slice(0, 3) },
])("Close approaches on $layout", ({ viewport, next }) => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await page.viewport(...viewport);
    await setLanguage("en-US");
    stopTime();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("opens on the next upcoming passes, in date order", async () => {
    await renderTable();

    expect(names()).toEqual(next);
  });

  it("expands in place to the whole week, and back", async () => {
    await renderTable();

    await userEvent.click(button("Show all 40"));

    await expect.element(rows()).toHaveLength(40);
    expect(names()[0]).toBe("(2015 XG352)");
    expect(names().at(-1)).toBe("(2020 AF2)");

    await userEvent.click(button("Show less"));
    await expect.poll(names).toEqual(next);
  });

  it("keeps the rows in view after collapsing", async () => {
    const section = await renderTableInLongPage();
    await userEvent.click(button("Show all 40"));
    button("Show less").element().scrollIntoView({ block: "center" });

    await userEvent.click(button("Show less"));

    const { top, bottom } = section.element().getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(-1);
    expect(bottom).toBeLessThanOrEqual(viewport[1] + 1);
  });

  it("marks past passes as passed and counts down to the others, in UTC days", async () => {
    // Dec 23 22:23 in Los Angeles is already Dec 24 in UTC
    await setTimeZone("America/Los_Angeles");
    await renderTable();
    await userEvent.click(button("Show all 40"));

    await expect.element(rows().filter({ hasText: /passed/ })).toHaveLength(5);
    await expect
      .element(row("(2009 WQ6)"))
      .toHaveTextContent(/Mon, Dec 21.*passed/);
    await expect
      .element(row("(2019 MG2)"))
      .toHaveTextContent(/Mon, Dec 21.*in 9 min/);
    await expect
      .element(row("(2016 BU)"))
      .toHaveTextContent(/Thu, Dec 24.*in 2 d 14 h/);
  });

  it("moves on when a pass happens while the page is open", async () => {
    await renderTable();

    await act(() => {
      vi.advanceTimersByTime(60_000);
    });
    await expect.element(row("(2019 MG2)")).toHaveTextContent("in 8 min");

    await act(() => {
      vi.advanceTimersByTime(8 * 60_000);
    });
    expect(names()).toHaveLength(next.length);
    expect(names()[0]).toBe("(2014 YC)");
  });

  it('shows every PHA in the week while "PHA only" is on', async () => {
    // One of the three has passed
    vi.setSystemTime(new Date("2026-12-24T00:00:00Z"));
    await renderTable();
    const before = names();
    await expect
      .element(button("PHA only"))
      .toHaveAttribute("aria-pressed", "false");

    await userEvent.click(button("PHA only"));

    await expect
      .element(button("PHA only"))
      .toHaveAttribute("aria-pressed", "true");
    expect(names()).toEqual(PHAS);
    await expect.element(row(PHAS[0])).toHaveTextContent("passed");
    await expect.element(button(/Show/)).not.toBeInTheDocument();

    await userEvent.click(button("PHA only"));
    await expect.poll(names).toEqual(before);
  });

  it("says when the week has no PHAs", async () => {
    const section = await renderTable(weekWithoutPhas);

    await userEvent.click(button("PHA only"));

    await expect
      .element(section)
      .toHaveTextContent("No potentially hazardous asteroids this week");
    await expect.element(rows()).toHaveLength(0);
  });

  it("says when every pass has happened, and can still show them", async () => {
    vi.setSystemTime(new Date("2026-12-27T23:50:00Z"));
    const section = await renderTable();

    await expect.element(section).toHaveTextContent("No more passes this week");
    await userEvent.click(button("Show all 40"));
    await expect.element(rows()).toHaveLength(40);
  });

  it("has a clear message for a week without objects", async () => {
    const section = await renderTable([]);

    await expect
      .element(section)
      .toHaveTextContent("No objects pass near Earth this week");
    expect(section.getByRole("button").elements()).toEqual([]);
  });

  it('hides "Show all" when every object is already showing', async () => {
    // None of them has passed
    await renderTable(week.slice(-3));

    await expect.element(rows()).toHaveLength(3);
    await expect.element(button(/Show/)).not.toBeInTheDocument();
  });

  it("labels objects PHA or Other, never Safe or Hazardous", async () => {
    const section = await renderTable();
    await userEvent.click(button("Show all 40"));

    await expect.element(row("(2019 YZ3)")).toHaveTextContent("◆ PHA");
    await expect.element(row("(2020 AZ1)")).toHaveTextContent("● Other");
    await expect.element(section).not.toHaveTextContent(/safe|hazardous/i);
  });

  it("highlights the closest PHA's distance only", async () => {
    await renderTable();
    await userEvent.click(button("Show all 40"));

    const color = (name: string, distance: string) =>
      getComputedStyle(row(name).getByText(distance).element()).color;
    const highlight = color("(2019 YZ3)", "22.8 LD");

    expect(highlight).toBe("rgb(245, 166, 35)");
    // Closer, but not a PHA
    expect(color("(2020 AZ1)", "22.3 LD")).not.toBe(highlight);
    // A PHA, but further away
    expect(color("33342 (1998 WT24)", "39.4 LD")).not.toBe(highlight);
  });

  it("shows distance in LD, size and speed in km/s", async () => {
    await renderTable();
    await userEvent.click(button("Show all 40"));

    await expect.element(row("33342 (1998 WT24)")).toHaveTextContent("39.4 LD");
    await expect.element(row("33342 (1998 WT24)")).toHaveTextContent("1.5 km");
    await expect
      .element(row("33342 (1998 WT24)"))
      .toHaveTextContent("12.2 km/s");
    await expect.element(row("(2019 YZ3)")).toHaveTextContent("334 m");
  });

  describe("the PHA explanation", () => {
    const EXPLANATION = /140 m or larger/;
    const findExplanation = () =>
      find(page.getByRole("tooltip", { name: EXPLANATION }));
    const chip = () => row(PHAS[0]).getByRole("button", { name: "PHA" });

    const renderPhas = async () => {
      await renderTable();
      await userEvent.click(button("PHA only"));
    };

    it("opens on hover", async () => {
      await renderPhas();
      await userEvent.hover(chip());
      await expect.element(await findExplanation()).toBeInTheDocument();
    });

    it("opens on keyboard focus and closes with Escape", async () => {
      await renderPhas();
      button("PHA only").element().focus();
      await userEvent.keyboard("{Tab}");
      await expect.element(chip()).toHaveFocus();
      await expect.element(await findExplanation()).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
    });

    it("stays open when keyboard focus scrolls the chip into view", async () => {
      await renderTableInLongPage();
      await userEvent.click(button("Show all 40"));
      window.scrollTo(0, 0);
      button("PHA only").element().focus({ preventScroll: true });
      expect(box(chip()).top).toBeGreaterThan(viewport[1]);

      await userEvent.keyboard("{Tab}");
      await expect.element(chip()).toHaveFocus();
      await findExplanation();
      // Long enough for the scroll event to arrive
      await act(() => new Promise((done) => setTimeout(done, 200)));

      expect(window.scrollY).toBeGreaterThan(0);
      await expect.element(page.getByRole("tooltip")).toBeInTheDocument();
    });

    it("opens on tap and closes on a tap elsewhere", async () => {
      await renderPhas();
      const tap = async (element: Locator) => {
        await fire(element, "pointerdown", { pointerType: "touch" });
        await fire(element, "pointerup", { pointerType: "touch" });
        await fire(element, "click");
      };

      await tap(chip());
      await expect.element(await findExplanation()).toBeInTheDocument();

      // Radix starts listening for outside taps a moment after it opens
      await act(() => new Promise((done) => setTimeout(done, 50)));
      await tap(page.getByRole("heading", { name: "Close approaches" }));
      await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
    });
  });

  it("keeps the filter and the expanded rows after a refresh", async () => {
    const { rerender } = await renderSection(
      <CloseApproaches approaches={week} />
    );
    await userEvent.click(button("Show all 40"));
    await userEvent.click(button("PHA only"));

    await rerender(
      <CloseApproaches approaches={getCloseApproaches(mockNeoWeekResponse)} />
    );
    expect(names()).toEqual(PHAS);

    await userEvent.click(button("PHA only"));
    await expect.element(rows()).toHaveLength(40);
  });

  it("shows sizes and speeds in imperial, and distance still in LD", async () => {
    const section = await renderTable(week, { unitSystem: "imperial" });
    await userEvent.click(button("Show all 40"));

    await expect.element(row("(2019 YZ3)")).toHaveTextContent(/1,09\d ft/);
    await expect.element(row("(2019 YZ3)")).toHaveTextContent("13.7 mi/s");
    await expect.element(row("(2019 YZ3)")).toHaveTextContent("22.8 LD");
    await expect
      .element(row("33342 (1998 WT24)"))
      .toHaveTextContent("7.6 mi/s");
    await expect.element(section).not.toHaveTextContent(/\d (m|km)\b|km\/s/);
  });

  it("writes dates in the browser's language", async () => {
    await setLanguage("de-DE");
    await renderTable();

    await expect.element(row("(2019 MG2)")).toHaveTextContent("Mo., 21. Dez.");
  });

  it.each(["metric", "imperial"] as const)(
    "fits the page's width in %s with every object showing",
    async (unitSystem) => {
      await renderTable(week, { unitSystem });
      await userEvent.click(button("Show all 40"));

      await expect.element(rows()).toHaveLength(40);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    }
  );

  it("sends no analytics", async () => {
    const capture = vi.spyOn(posthog, "capture");
    await renderTable();

    await userEvent.click(button("Show all 40"));
    await userEvent.click(button("PHA only"));
    await userEvent.hover(row(PHAS[0]).getByRole("button"));
    await find(page.getByRole("tooltip"));

    expect(capture).not.toHaveBeenCalled();
  });
});

describe("Close approaches layout", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    stopTime();
  });

  afterEach(() => page.viewport(414, 896));

  it("is a table on desktop, with AU, UTC and right-aligned numbers", async () => {
    await page.viewport(...DESKTOP);
    const section = await renderTable();

    expect(
      section
        .getByCss("thead th")
        .elements()
        .map((h) => h.textContent)
    ).toEqual([
      "Object", "Type", "Closest approach UTC", "Distance", "Diameter", "Speed",
    ]);
    await expect.element(row("(2020 AZ1)")).toHaveTextContent("0.0573 AU");
    const cells = row("(2020 AZ1)").getByRole("cell").elements();
    expect(
      cells.map((cell) => getComputedStyle(cell).textAlign === "right")
    ).toEqual([false, false, true, true, true]);

    await expect
      .element(section)
      .toHaveTextContent("sorted by date · 40 objects");
    await userEvent.click(button("PHA only"));
    await expect
      .element(section)
      .toHaveTextContent("sorted by date · 3 of 40 objects");
  });

  it("is a list on mobile, without AU", async () => {
    await page.viewport(...MOBILE);
    const section = await renderTable();

    await expect.element(section.getByRole("table")).not.toBeInTheDocument();
    await expect.element(section.getByRole("listitem")).toHaveLength(3);
    await expect.element(section).not.toHaveTextContent("AU");
    await expect.element(section).toHaveTextContent("UTC");
  });

  it("changes when the screen is rotated or resized", async () => {
    await page.viewport(...DESKTOP);
    await renderTable();

    await page.viewport(...MOBILE);
    await expect.poll(() => names()).toEqual(NEXT_10.slice(0, 3));
  });
});
