import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { drawFrame } from "@/features/command-center/scene/draw-frame";
import { MOBILE, SIDEWAYS, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { weekWithClosestPha } from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
} from "@/test/mocks/close-approaches";
import {
  box,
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
  const scene = await screen.findByRole("img", { name: /passing Earth/ });
  await waitFor(() => expect(drawFrame).toHaveBeenCalled());
  return scene;
};
const findAlertBar = () =>
  screen.findByRole("button", { name: /^Alert level/ });
const footer = () => screen.getByRole("contentinfo");
const footerLinks = () => within(footer()).getAllByRole("link");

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
        renderApp();
        const bar = await findAlertBar();
        await findScene();

        expect(box(bar)).toMatchObject({ left: 0, height: 44, bottom: height });
        expect(box(footer())).toMatchObject({ height: 44, bottom: height });
        expect(bar.scrollHeight).toBeLessThanOrEqual(44);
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
      renderApp();

      expect(box(await findScene()).height).toBeGreaterThan(180);
    });

    it("starts with every asteroid in view, clear of the controls", async () => {
      await page.viewport(...SIDEWAYS);
      renderApp();
      const scene = await findScene();
      const { top } = box(scene);
      const controlsTop = box(screen.getByRole("button", { name: "View" })).top;

      const { markers } = vi.mocked(drawFrame).mock.lastCall![1];
      expect(markers).toHaveLength(34);
      for (const { x, y } of markers) {
        expect(x).toBeGreaterThan(8);
        expect(x).toBeLessThan(SIDEWAYS[0] - 8);
        expect(y).toBeGreaterThan(8);
        expect(y).toBeLessThan(controlsTop - top);
      }
    });

    it("fits the longest alert on the line", async () => {
      worker.use(
        closeApproaches(
          weekWithClosestPha({
            missDistanceAu: { best: 0.002, min: 0.002, max: 0.002 },
          })
        )
      );
      await page.viewport(...NARROWEST);
      renderApp();

      const bar = await findAlertBar();
      expect(bar).toHaveTextContent("Inside the Moon's orbit");
      const text = bar.querySelector("span")!;
      expect(box(text).height).toBeLessThanOrEqual(44);
    });

    it.each([SIDEWAYS, NARROWEST])(
      "puts the bar of true scale on the footer's line too, at %s × %s",
      async (width, height) => {
        await page.viewport(width, height);
        renderApp();
        await findScene();
        await userEvent.click(
          button(await openAsteroid("2026 YP"), "See true scale")
        );

        const bar = await screen.findByRole("group", {
          name: "2026 YP at true scale",
        });
        expect(box(bar)).toMatchObject({ height: 44, bottom: height });
        expect(bar.scrollWidth).toBeLessThanOrEqual(box(bar).width);
        const name = within(bar).getByText("2026 YP");
        expect(name.scrollWidth).toBe(name.clientWidth);
        expect(box(footerLinks()[0]).left).toBeGreaterThanOrEqual(
          box(bar).right
        );
      }
    );
  });

  describe("sheets on a phone held sideways", () => {
    const [, height] = SIDEWAYS;
    const expectHeight = (sheet: HTMLElement, expected: number) =>
      waitFor(() => expect(box(sheet).height).toBeCloseTo(expected, 0));

    beforeEach(() => page.viewport(...SIDEWAYS));

    it("open at full height", async () => {
      renderApp();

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
      renderApp();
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
        renderApp();

        expect(box(await findScene()).height).toBe(sceneHeight);
        const { scrollWidth, scrollHeight } = document.documentElement;
        expect(scrollWidth).toBe(width);
        expect(scrollHeight).toBeGreaterThan(height);

        const timeline = screen.getByRole("group", { name: "Timeline" });
        expect(box(timeline).top).toBeGreaterThanOrEqual(
          box(screen.getByRole("main")).bottom - 1
        );
        window.scrollTo(0, scrollHeight);
        expect(box(footer()).bottom).toBeCloseTo(height, 0);
      }
    );

    it("doesn't scroll from 320px tall", async () => {
      await page.viewport(844, 320);
      renderApp();
      await findScene();

      expect(document.documentElement.scrollHeight).toBe(320);
    });

    it("scrolls the page with the wheel over the scene, and still zooms by pinching", async () => {
      await page.viewport(320, 256);
      renderApp();
      const scene = await findScene();
      const zoom = () => vi.mocked(drawFrame).mock.lastCall![1].zoom;

      // `true` when the browser may scroll
      expect(fireEvent.wheel(scene, { deltaY: 200 })).toBe(true);
      expect(zoom()).toBe(1);

      expect(fireEvent.wheel(scene, { deltaY: -50, ctrlKey: true })).toBe(
        false
      );
      await waitFor(() => expect(zoom()).toBeGreaterThan(1));
    });

    it("fills the window when there is no data", async () => {
      worker.use(failingCloseApproaches());
      await page.viewport(844, 319);
      renderApp();

      await screen.findByRole("button", { name: "Try again" });
      expect(box(footer()).bottom).toBe(319);
    });
  });

  it("keeps the asteroid and the time when the phone turns", async () => {
    await page.viewport(...MOBILE);
    const { address } = renderApp();
    await findScene();
    const panel = await openAsteroid("2026 YP");
    await userEvent.click(button(panel, "Go to closest approach"));
    const clock = screen.getByTestId("timeline-clock");
    await waitFor(() => expect(clock).toHaveTextContent("Dec 27, 10:04 UTC"));

    for (const [viewport, sheetHeight] of [
      [SIDEWAYS, SIDEWAYS[1] - 24],
      [MOBILE, MOBILE[1] / 2],
    ] as const) {
      await act(() => page.viewport(...viewport));

      expect(await findDetails("2026 YP")).toBe(panel);
      await waitFor(() =>
        expect(box(panel).height).toBeCloseTo(sheetHeight, 0)
      );
      expect(address()).toBe("/?asteroid=2026-YP");
      expect(clock).toHaveTextContent("Dec 27, 10:04 UTC");
      const { markers } = vi.mocked(drawFrame).mock.lastCall![1];
      expect(markers.find((m) => m.isSelected)?.designation).toBe("2026 YP");
    }
  });

  it("keeps the alert's sheet open when the phone turns", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    await userEvent.click(await findAlertBar());
    const sheet = await findPanel("This week's alert level");

    await act(() => page.viewport(...SIDEWAYS));

    expect(await findPanel("This week's alert level")).toBe(sheet);
  });
});
