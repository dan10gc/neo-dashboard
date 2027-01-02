import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { savedWeek } from "@/test/fixtures/saved-week";
import { box, find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";
import {
  button,
  content,
  expectNoPanel,
  findDetails,
  findPanel,
  findPassesButton,
  openAsteroid,
  openPasses,
  row,
} from "@/test/panels";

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
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await expect
        .element(content(panel))
        .toHaveTextContent(
          new RegExp(
            [
              "2026 YP.*Other.*Closest this week",
              "Miss distance.*1\\.4 LD.*0\\.0036 AU.*± less than 0\\.1 LD",
              "Closest.*Dec 27.*10:04 UTC.*± 8 min",
              "Go to closest approach.*Share",
              "Speed.*\\d+\\.\\d km/s",
              "Size.*3–7 m.*estimated from brightness",
              "Distance at Dec 26, 17:40 UTC.*1\\.5 LD.*0\\.0037 AU",
              "Distance for each day.*Sat, Dec 26.*1\\.4 LD.*Fri, Jan 1.*2\\.6 LD",
              "Direction.*to the side of Earth, as seen from the Sun, above the plane",
              "Path shape.*bends by about 12° over the week",
              "Can I see it\\?.*Too faint for most backyard telescopes",
              "Positions calculated by NASA's JPL",
            ].join(".*")
          )
        );
      await expect.element(panel.getByTestId("week-curve")).toBeVisible();
      await expect.element(panel).not.toHaveTextContent("Uncertain path");
      await expect
        .element(panel)
        .not.toHaveTextContent("potentially hazardous");
    });

    it("explain what PHA means", async () => {
      await renderApp();
      const panel = await openAsteroid("5693 (1993 EA)");

      await expect
        .element(content(panel))
        .toHaveTextContent(
          /PHA.*What PHA means.*size and orbit.*doesn't mean an impact is expected/
        );
      await expect
        .element(panel)
        .toHaveTextContent("An 8-inch or larger telescope");
      await expect.element(panel).not.toHaveTextContent("Closest this week");
    });

    it("follow the chosen units, except for distances", async () => {
      localStorage.setItem("unitSystem", "imperial");
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await expect
        .element(panel)
        .toHaveTextContent(/Speed.*mi\/s.*Size.*11–25 ft/);
      await expect.element(panel).toHaveTextContent("1.4 LD");
    });

    it("say when a path is uncertain", async () => {
      await renderApp();
      const panel = await openAsteroid("2021 PF7");

      await expect.element(panel).toHaveTextContent("Probably 7.9–23.9 LD");
      await expect.element(panel).toHaveTextContent("± 18 h 19 min");
      await expect
        .element(panel)
        .toHaveTextContent(
          /Uncertain path.*JPL's best estimate\. The asteroid is probably within 9\.1 LD of this path\./
        );
      await expect.element(panel).not.toHaveTextContent("up to");
    });

    it("leave out what needs a path when there is none", async () => {
      worker.use(
        closeApproaches(
          weekWith("2026 YP", { path: null, brightestMagnitude: null, size: null })
        )
      );
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await expect.element(panel).toHaveTextContent("Path not available");
      await expect
        .element(panel.getByTestId("week-curve"))
        .not.toBeInTheDocument();
      await expect.element(panel).toHaveTextContent("1.4 LD");
      await expect.element(panel).toHaveTextContent("Size unknown");
      await expect.element(panel).toHaveTextContent("Brightness unknown");
      for (const text of [
        "Distance for each day",
        "Direction",
        "Path shape",
        "Uncertain path",
        "Positions calculated",
        "Distance at",
        "Go to closest approach",
      ]) {
        await expect.element(panel).not.toHaveTextContent(text);
      }
    });
  });

  describe.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])("on $layout", ({ viewport }) => {
    beforeEach(() => page.viewport(...viewport));

    it("go through the passes in date order, and stop at both ends", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YR1");
      const previous = button(panel, "Previous asteroid");
      const next = button(panel, "Next asteroid");
      await expect.element(previous).toHaveAttribute("aria-disabled", "true");

      await userEvent.click(next);
      await findDetails("2026 YE1");
      await userEvent.click(next);
      await findDetails("2015 XN");
      await expect.element(next).toHaveFocus();
      await userEvent.click(previous);
      await findDetails("2026 YE1");
      await userEvent.click(previous);
      await findDetails("2026 YR1");
      previous.element().focus();
      await userEvent.keyboard("{Enter}");

      await expect.element(await findDetails("2026 YR1")).toBeVisible();
    });

    it("start at the top for each asteroid", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");
      content(panel).element().scrollTop = 200;
      expect(content(panel).element().scrollTop).toBeGreaterThan(0);

      await userEvent.click(button(panel, "Next asteroid"));

      await findDetails("2026 YD");
      expect(content(panel).element().scrollTop).toBe(0);
    });

    it("return to the same place in the list with Back", async () => {
      const { goBack } = await renderApp();
      const list = await openPasses();
      const picked = row(list, "2026 XO9");
      picked.element().scrollIntoView({ block: "center" });
      const { scrollTop } = content(list).element();
      expect(scrollTop).toBeGreaterThan(500);
      await userEvent.click(picked);
      const panel = await findDetails("2026 XO9");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 WE1");

      await goBack();

      const again = await findPanel("All passes");
      await expect.element(row(again, "2026 XO9")).toHaveFocus();
      expect(content(again).element().scrollTop).toBeCloseTo(scrollTop, 0);

      await goBack();
      await expectNoPanel();
      expect(content(await openPasses()).element().scrollTop).toBe(0);
    });

    it("leave no step behind when closed", async () => {
      const { goBack } = await renderApp("/close-approach-info");
      await find(page.getByText("Understanding Close Approach Alerts"));
      await userEvent.click(
        page.getByRole("link", { name: "Back to this week" }).elements()[0]
      );
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");

      await userEvent.keyboard("{Escape}{Escape}");

      await expectNoPanel();
      const opener = await findPassesButton();
      await expect.element(opener).toHaveFocus();
      await goBack();
      await find(page.getByText("Understanding Close Approach Alerts"));
    });

    it("have a text contrast of at least 4.5:1", async () => {
      await renderApp();
      await openAsteroid("2021 PF7");

      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("return to the list from the header on desktop", async () => {
    const { goBack } = await renderApp();
    await openAsteroid("2026 YP");

    await userEvent.click(await findPassesButton());

    await expect.element(await findPanel("All passes")).toBeVisible();
    await goBack();
    await expectNoPanel();
  });

  describe("in the sheet on a phone", () => {
    const [, height] = MOBILE;
    const half = height / 2;
    const full = height - 24;
    const backdrop = () =>
      getComputedStyle(page.getByTestId("sheet-backdrop").element())
        .backgroundColor;
    // The alpha of either "rgba(0, 0, 0, 0)" or "oklab(0 0 0 / 0)"
    const TRANSPARENT = /[\s,]0\)$/;
    const DIMMED = /[\s,]0\.8\)$/;
    const expectHeight = async (panel: Locator, expected: number) => {
      await expect.poll(() => box(panel).height).toBeCloseTo(expected, 0);
      await expect.poll(() => box(panel).bottom).toBeCloseTo(height, 0);
    };
    const drag = (panel: Locator, distance: number) =>
      userEvent.dragAndDrop(
        panel.getByTestId("sheet-bar"),
        document.documentElement,
        {
          sourcePosition: { x: 60, y: 20 },
          targetPosition: { x: 60, y: box(panel).top + 20 + distance },
        }
      );

    beforeEach(() => page.viewport(...MOBILE));

    it("open at half height, without dimming the page", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await expectHeight(panel, half);
      await expect.poll(() => backdrop()).toMatch(TRANSPARENT);
    });

    it("grow and shrink with a button, and dim the page at full height", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);
      await expect.poll(() => backdrop()).toMatch(DIMMED);

      await userEvent.click(button(panel, "Next asteroid"));
      await expectHeight(await findDetails("2026 YD"), full);

      await userEvent.click(button(panel, "Shrink"));
      await expectHeight(panel, half);
      await expect.poll(() => backdrop()).toMatch(TRANSPARENT);
    });

    it("pull up to full height, and down again to close", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await drag(panel, -300);
      await expectHeight(panel, full);
      await drag(panel, 200);
      await expectHeight(panel, half);
      await drag(panel, 200);

      await expectNoPanel();
    });

    it("close from full height when pulled past half", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);

      await drag(panel, 600);

      await expectNoPanel();
    });

    it("open at half height again after the list", async () => {
      const { goBack } = await renderApp();
      const panel = await openAsteroid("2026 YP");
      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, full);
      await goBack();
      const list = await findPanel("All passes");
      await expect
        .element(list.getByRole("button", { name: "Shrink" }))
        .not.toBeInTheDocument();
      await expectHeight(list, full);

      await userEvent.click(row(list, "2026 YD"));

      await expectHeight(await findDetails("2026 YD"), half);
    });

    it("fit the title bar on the narrowest phones", async () => {
      await page.viewport(320, 640);
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      expect(panel.element().scrollWidth).toBe(320);
      expect(box(button(panel, "Close")).right).toBeLessThanOrEqual(320);
      expect(box(button(panel, "Close")).width).toBe(44);
    });
  });
});
