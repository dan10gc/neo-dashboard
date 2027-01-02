import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { drawFrame } from "@/features/command-center/scene/draw-frame";
import { MOBILE, SIDEWAYS, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { fire } from "@/test/events";
import { weekWithClosestPha } from "@/test/fixtures/saved-week";
import { box, find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
} from "@/test/mocks/close-approaches";
import {
  button,
  findDetails,
  findPanel,
  openAsteroid,
  openPasses,
} from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

/** The narrowest window where the alert shares the footer's line */
const NARROWEST = [656, 390] as const;

const findScene = async () => {
  const scene = await find(page.getByRole("img", { name: /passing Earth/ }));
  await expect.poll(() => drawFrame).toHaveBeenCalled();
  return scene;
};
const findAlertBar = () =>
  find(page.getByRole("button", { name: /^Alert level/ }));
const footer = () => page.getByRole("contentinfo");
const footerLinks = () => footer().getByRole("link").elements();

describe("Short windows", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    vi.mocked(drawFrame).mockClear();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  describe("on a phone held sideways", () => {
    // The second is the smallest that shares the line, the third the tallest
    it.each([SIDEWAYS, NARROWEST, [844, 499]] as const)(
      "puts the alert and the footer on one 44px line, at %s × %s",
      async (width, height) => {
        await page.viewport(width, height);
        await renderApp();
        const bar = await findAlertBar();
        await findScene();

        expect(box(bar)).toMatchObject({ left: 0, height: 44, bottom: height });
        expect(box(footer())).toMatchObject({ height: 44, bottom: height });
        expect(bar.element().scrollHeight).toBeLessThanOrEqual(44);
        for (const link of footerLinks()) {
          expect(box(link).left).toBeGreaterThanOrEqual(box(bar).right);
          expect(box(link).right).toBeLessThanOrEqual(width);
          expect(box(link).height).toBe(44);
        }
        const { scrollWidth, scrollHeight } = document.documentElement;
        expect([scrollWidth, scrollHeight]).toEqual([width, height]);
        expect(findLowContrastText()).toEqual([]);
      }
    );

    it("leaves the scene about half of the window", async () => {
      await page.viewport(...SIDEWAYS);
      await renderApp();

      expect(box(await findScene()).height).toBeGreaterThan(180);
    });

    // The second is about what the browser's own bars leave
    it.each([
      { viewport: SIDEWAYS, smallest: 130 },
      { viewport: [844, 340], smallest: 80 },
      { viewport: [667, 375], smallest: 115 },
    ] as const)(
      "draws every asteroid between the scale note and the buttons, at $viewport",
      async ({ viewport: [width, height], smallest }) => {
        await page.viewport(width, height);
        await renderApp();
        const scene = box(await findScene());
        const scaleNote = page.getByRole("button", {
          name: /^Distances compressed/,
        });
        // Its width in Inter. Tests use the computer's own font, which can be
        // too wide for the scene to fit beside the note
        scaleNote.element().style.width = "400px";

        const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];
        const sceneWidth = () => {
          const xs = lastFrame().rings.at(-1)!.points.map(({ x }) => x);
          return Math.max(...xs) - Math.min(...xs);
        };
        await expect.poll(sceneWidth).toBeGreaterThan(smallest);

        const note = box(scaleNote);
        const view = box(page.getByRole("button", { name: "View" }));
        const markers = () =>
          lastFrame().markers.map(({ x, y }) => ({
            x: scene.left + x,
            y: scene.top + y,
          }));
        // The scene moves there from where it was before the note's new width
        await expect
          .poll(() =>
            markers().filter(
              ({ x, y }) =>
                (x < note.right && y > note.top) ||
                (x > view.left && y > view.top)
            )
          )
          .toEqual([]);
        expect(markers()).toHaveLength(34);
        for (const { y } of markers()) {
          expect(y).toBeGreaterThan(scene.top + 8);
          expect(y).toBeLessThan(scene.bottom - 8);
        }
      }
    );

    it("fits the longest alert on the line", async () => {
      worker.use(
        closeApproaches(
          weekWithClosestPha({
            missDistanceAu: { best: 0.002, min: 0.002, max: 0.002 },
          })
        )
      );
      await page.viewport(...NARROWEST);
      await renderApp();

      const bar = await findAlertBar();
      await expect.element(bar).toHaveTextContent("Inside the Moon's orbit");
      const text = bar.element().querySelector("span")!;
      expect(box(text).height).toBeLessThanOrEqual(44);
    });

    it.each([SIDEWAYS, NARROWEST])(
      "puts the bar of true scale on the footer's line too, at %s × %s",
      async (width, height) => {
        await page.viewport(width, height);
        await renderApp();
        await findScene();
        await userEvent.click(
          button(await openAsteroid("2026 YP"), "See true scale")
        );

        const bar = await find(
          page.getByRole("group", {
            name: "2026 YP at true scale",
          })
        );
        expect(box(bar)).toMatchObject({ height: 44, bottom: height });
        expect(bar.element().scrollWidth).toBeLessThanOrEqual(box(bar).width);
        const name = bar.getByText("2026 YP");
        expect(name.element().scrollWidth).toBe(name.element().clientWidth);
        expect(box(footerLinks()[0]).left).toBeGreaterThanOrEqual(
          box(bar).right
        );
      }
    );
  });

  describe("sheets on a phone held sideways", () => {
    const [, height] = SIDEWAYS;
    const expectHeight = (sheet: Locator, expected: number) =>
      expect.poll(() => box(sheet).height).toBeCloseTo(expected, 0);

    beforeEach(() => page.viewport(...SIDEWAYS));

    it("open at full height", async () => {
      await renderApp();

      await userEvent.click(await findAlertBar());
      await expectHeight(
        await findPanel("This week's alert level"),
        height - 24
      );
      await userEvent.keyboard("{Escape}");

      const list = await openPasses();
      await expectHeight(list, height - 24);
      await userEvent.keyboard("{Escape}");
      await expectHeight(await openAsteroid("2026 YP"), height - 24);
    });

    it("shrink to half, so the scene can be seen", async () => {
      await renderApp();
      const panel = await openAsteroid("2026 YP");

      await userEvent.click(button(panel, "Go to closest approach"));
      await expectHeight(panel, height / 2);

      await userEvent.click(button(panel, "Expand"));
      await expectHeight(panel, height - 24);
      await userEvent.click(button(panel, "Shrink"));
      await expectHeight(panel, height / 2);
    });
  });

  describe("in windows too short for everything", () => {
    it.each([
      { layout: "a phone held sideways", viewport: [844, 319], sceneHeight: 200 },
      // 1280 × 1024 at 400% zoom
      { layout: "a zoomed window", viewport: [320, 256], sceneHeight: 200 },
      // Here the alert and the footer each have their own line
      { layout: "a narrow window", viewport: [320, 399], sceneHeight: 200 },
      // Its view buttons need more
      { layout: "desktop", viewport: [1280, 300], sceneHeight: 232 },
    ] as const)(
      "scrolls the page and keeps the scene's height on $layout",
      async ({ viewport: [width, height], sceneHeight }) => {
        await page.viewport(width, height);
        await renderApp();

        expect(box(await findScene()).height).toBe(sceneHeight);
        const { scrollWidth, scrollHeight } = document.documentElement;
        expect(scrollWidth).toBe(width);
        expect(scrollHeight).toBeGreaterThan(height);

        const timeline = page.getByRole("group", { name: "Timeline" });
        expect(box(timeline).top).toBeGreaterThanOrEqual(
          box(page.getByRole("main")).bottom - 1
        );
        window.scrollTo(0, scrollHeight);
        expect(box(footer()).bottom).toBeCloseTo(height, 0);
      }
    );

    it("doesn't scroll from 320px tall", async () => {
      await page.viewport(844, 320);
      await renderApp();
      await findScene();

      expect(document.documentElement.scrollHeight).toBe(320);
    });

    it("scrolls the page with the wheel over the scene, and still zooms by pinching", async () => {
      await page.viewport(320, 256);
      await renderApp();
      const scene = await findScene();
      const zoom = () => vi.mocked(drawFrame).mock.lastCall![1].zoom;

      // `true` when the browser may scroll
      expect(await fire(scene, "wheel", { deltaY: 200 })).toBe(true);
      expect(zoom()).toBe(1);

      expect(await fire(scene, "wheel", { deltaY: -50, ctrlKey: true })).toBe(
        false
      );
      await expect.poll(() => zoom()).toBeGreaterThan(1);
    });

    it("fills the window when there is no data", async () => {
      worker.use(failingCloseApproaches());
      await page.viewport(844, 319);
      await renderApp();

      await find(page.getByRole("button", { name: "Try again" }));
      expect(box(footer()).bottom).toBe(319);
    });
  });

  it("keeps the asteroid and the time when the phone turns", async () => {
    await page.viewport(...MOBILE);
    const { address } = await renderApp();
    await findScene();
    const panel = await openAsteroid("2026 YP");
    await userEvent.click(button(panel, "Go to closest approach"));
    const clock = page.getByTestId("timeline-clock");
    const element = panel.element();
    await expect.element(clock).toHaveTextContent("Dec 27, 10:04 UTC");

    for (const [viewport, sheetHeight] of [
      [SIDEWAYS, SIDEWAYS[1] - 24],
      [MOBILE, MOBILE[1] / 2],
    ] as const) {
      await page.viewport(...viewport);

      expect((await findDetails("2026 YP")).element()).toBe(element);
      await expect.poll(() => box(panel).height).toBeCloseTo(sheetHeight, 0);
      expect(address()).toBe("/?asteroid=2026-YP");
      await expect.element(clock).toHaveTextContent("Dec 27, 10:04 UTC");
      const { markers } = vi.mocked(drawFrame).mock.lastCall![1];
      expect(markers.find((m) => m.isSelected)?.designation).toBe("2026 YP");
    }
  });

  it("keeps the alert's sheet open when the phone turns", async () => {
    await page.viewport(...MOBILE);
    await renderApp();
    await userEvent.click(await findAlertBar());
    const sheet = (await findPanel("This week's alert level")).element();

    await page.viewport(...SIDEWAYS);

    expect((await findPanel("This week's alert level")).element()).toBe(sheet);
  });
});
