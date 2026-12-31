import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { savedWeek } from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";
import {
  box,
  expectNoPanel,
  findPanel,
  findPassesButton,
  openPasses,
  settled,
} from "@/test/panels";

const button = (panel: HTMLElement, name: string) =>
  within(panel).getByRole("button", { name });
const row = (panel: HTMLElement, name: string) =>
  within(panel).getByRole("button", {
    name: (accessibleName) => accessibleName.startsWith(`${name} `),
  });
const content = (panel: HTMLElement) =>
  within(panel).getByRole("group", { name: "Content" });

const findDetails = async (name: string) => {
  const panel = await findPanel(`Asteroid ${name}`);
  await within(panel).findByRole("heading", { level: 3, name });
  await settled(panel);
  return panel;
};
const openAsteroid = async (name: string) => {
  const list = await openPasses();
  await userEvent.click(row(list, name));
  return findDetails(name);
};
const weekWith = (
  designation: string,
  changes: Partial<Pass>
): CloseApproaches => ({
  ...savedWeek,
  passes: savedWeek.passes.map((pass) =>
    pass.designation === designation ? { ...pass, ...changes } : pass
  ),
});

describe("Asteroid details", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    await page.viewport(...DESKTOP);
  });

  afterEach(async () => {
    localStorage.clear();
    await page.viewport(414, 896);
  });

  describe("the facts", () => {
    it("come in the spec's order", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");

      expect(content(panel)).toHaveTextContent(
        new RegExp(
          [
            "2026 YP.*Other.*Closest this week",
            "Miss distance.*1\\.4 LD.*0\\.0036 AU.*± less than 0\\.1 LD",
            "Closest.*Dec 27.*10:04 UTC.*± 8 min",
            "Speed.*\\d+\\.\\d km/s",
            "Size.*3–7 m.*estimated from brightness",
            "Distance for each day.*Sat, Dec 26.*1\\.4 LD.*Fri, Jan 1.*2\\.6 LD",
            "Direction.*to the side of Earth, as seen from the Sun, above the plane",
            "Path shape.*bends by about 12° over the week",
            "Can I see it\\?.*Too faint for most backyard telescopes",
            "Positions calculated by NASA's JPL",
          ].join(".*")
        )
      );
      expect(within(panel).getByTestId("week-curve")).toBeVisible();
      expect(panel).not.toHaveTextContent("Uncertain path");
      expect(panel).not.toHaveTextContent("potentially hazardous");
    });

    it("explain what PHA means", async () => {
      renderApp();
      const panel = await openAsteroid("5693 (1993 EA)");

      expect(content(panel)).toHaveTextContent(
        /PHA.*What PHA means.*size and orbit.*doesn't mean an impact is expected/
      );
      expect(panel).toHaveTextContent("An 8-inch or larger telescope");
      expect(panel).not.toHaveTextContent("Closest this week");
    });

    it("follow the chosen units, except for distances", async () => {
      localStorage.setItem("unitSystem", "imperial");
      renderApp();
      const panel = await openAsteroid("2026 YP");

      expect(panel).toHaveTextContent(/Speed.*mi\/s.*Size.*11–25 ft/);
      expect(panel).toHaveTextContent("1.4 LD");
    });

    it("say when a path is uncertain", async () => {
      renderApp();
      const panel = await openAsteroid("2021 PF7");

      expect(panel).toHaveTextContent("Probably 7.9–23.9 LD");
      expect(panel).toHaveTextContent("± 18 h 19 min");
      expect(panel).toHaveTextContent(
        /Uncertain path.*JPL's best estimate\. The asteroid is probably within 9\.1 LD of this path\./
      );
      expect(panel).not.toHaveTextContent("up to");
    });

    it("leave out what needs a path when there is none", async () => {
      worker.use(
        closeApproaches(
          weekWith("2026 YP", { path: null, brightestMagnitude: null, size: null })
        )
      );
      renderApp();
      const panel = await openAsteroid("2026 YP");

      expect(panel).toHaveTextContent("Path not available");
      expect(within(panel).queryByTestId("week-curve")).toBeNull();
      expect(panel).toHaveTextContent("1.4 LD");
      expect(panel).toHaveTextContent("Size unknown");
      expect(panel).toHaveTextContent("Brightness unknown");
      for (const text of [
        "Distance for each day",
        "Direction",
        "Path shape",
        "Uncertain path",
        "Positions calculated",
      ]) {
        expect(panel).not.toHaveTextContent(text);
      }
    });
  });

  describe.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])("on $layout", ({ viewport }) => {
    beforeEach(() => page.viewport(...viewport));

    it("go through the passes in date order, and stop at both ends", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YR1");
      const previous = button(panel, "Previous asteroid");
      const next = button(panel, "Next asteroid");
      expect(previous).toHaveAttribute("aria-disabled", "true");

      await userEvent.click(next);
      await findDetails("2026 YE1");
      await userEvent.click(next);
      await findDetails("2015 XN");
      expect(next).toHaveFocus();
      await userEvent.click(previous);
      await findDetails("2026 YE1");
      await userEvent.click(previous);
      await findDetails("2026 YR1");
      act(() => previous.focus());
      await userEvent.keyboard("{Enter}");

      expect(await findDetails("2026 YR1")).toBeVisible();
    });

    it("start at the top for each asteroid", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");
      content(panel).scrollTop = 200;
      expect(content(panel).scrollTop).toBeGreaterThan(0);

      await userEvent.click(button(panel, "Next asteroid"));

      await findDetails("2026 YD");
      expect(content(panel).scrollTop).toBe(0);
    });

    it("return to the same place in the list with Back", async () => {
      const { goBack } = renderApp();
      const list = await openPasses();
      const picked = row(list, "2026 XO9");
      picked.scrollIntoView({ block: "center" });
      const { scrollTop } = content(list);
      expect(scrollTop).toBeGreaterThan(500);
      await userEvent.click(picked);
      const panel = await findDetails("2026 XO9");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 WE1");

      await goBack();

      const again = await findPanel("All passes");
      await waitFor(() => expect(row(again, "2026 XO9")).toHaveFocus());
      expect(content(again).scrollTop).toBeCloseTo(scrollTop, 0);

      await goBack();
      await expectNoPanel();
      expect(content(await openPasses()).scrollTop).toBe(0);
    });

    it("leave no step behind when closed", async () => {
      const { goBack } = renderApp("/close-approach-info");
      await screen.findByText("Understanding Close Approach Alerts");
      await userEvent.click(
        screen.getAllByRole("link", { name: "Back to this week" })[0]
      );
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");

      await userEvent.keyboard("{Escape}{Escape}");

      await expectNoPanel();
      const opener = await findPassesButton();
      await waitFor(() => expect(opener).toHaveFocus());
      await goBack();
      await screen.findByText("Understanding Close Approach Alerts");
    });

    it("have a text contrast of at least 4.5:1", async () => {
      renderApp();
      await openAsteroid("2021 PF7");

      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("return to the list from the header on desktop", async () => {
    const { goBack } = renderApp();
    await openAsteroid("2026 YP");

    await userEvent.click(await findPassesButton());

    expect(await findPanel("All passes")).toBeVisible();
    await goBack();
    await expectNoPanel();
  });

  describe("in the sheet on a phone", () => {
    const [, height] = MOBILE;
    const half = height / 2;
    const full = height - 24;
    const backdrop = () =>
      getComputedStyle(screen.getByTestId("sheet-backdrop")).backgroundColor;
    // The alpha of either "rgba(0, 0, 0, 0)" or "oklab(0 0 0 / 0)"
    const TRANSPARENT = /[\s,]0\)$/;
    const DIMMED = /[\s,]0\.8\)$/;
    const expectHeight = (panel: HTMLElement, expected: number) =>
      waitFor(() => {
        expect(box(panel).height).toBeCloseTo(expected, 0);
        expect(box(panel).bottom).toBeCloseTo(height, 0);
      });
    const drag = (panel: HTMLElement, distance: number) =>
      userEvent.dragAndDrop(
        within(panel).getByTestId("sheet-bar"),
        document.documentElement,
        {
          sourcePosition: { x: 60, y: 20 },
          targetPosition: { x: 60, y: box(panel).top + 20 + distance },
        }
      );

    beforeEach(() => page.viewport(...MOBILE));

    it("open at half height, without dimming the page", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");

      await expectHeight(panel, half);
      await waitFor(() => expect(backdrop()).toMatch(TRANSPARENT));
    });

    it("grow and shrink with a button, and dim the page at full height", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");

      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);
      await waitFor(() => expect(backdrop()).toMatch(DIMMED));

      await userEvent.click(button(panel, "Next asteroid"));
      await expectHeight(await findDetails("2026 YD"), full);

      await userEvent.click(button(panel, "Shrink"));
      await expectHeight(panel, half);
      await waitFor(() => expect(backdrop()).toMatch(TRANSPARENT));
    });

    it("pull up to full height, and down again to close", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");

      await drag(panel, -300);
      await expectHeight(panel, full);
      await drag(panel, 200);
      await expectHeight(panel, half);
      await drag(panel, 200);

      await expectNoPanel();
    });

    it("close from full height when pulled past half", async () => {
      renderApp();
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);

      await drag(panel, 600);

      await expectNoPanel();
    });

    it("open at half height again after the list", async () => {
      const { goBack } = renderApp();
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);
      await goBack();
      const list = await findPanel("All passes");
      expect(within(list).queryByRole("button", { name: "Shrink" })).toBeNull();
      await expectHeight(list, full);

      await userEvent.click(row(list, "2026 YD"));

      await expectHeight(await findDetails("2026 YD"), half);
    });

    it("fit the title bar on the narrowest phones", async () => {
      await page.viewport(320, 640);
      renderApp();
      const panel = await openAsteroid("2026 YP");

      expect(panel.scrollWidth).toBe(320);
      expect(box(button(panel, "Close")).right).toBeLessThanOrEqual(320);
      expect(box(button(panel, "Close")).width).toBe(44);
    });
  });
});
