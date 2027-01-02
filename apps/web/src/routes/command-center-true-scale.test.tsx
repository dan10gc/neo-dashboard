import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { drawFrame } from "@/features/command-center/scene/draw-frame";
import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setReducedMotion,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { act, fire } from "@/test/events";
import { weekWithoutPaths } from "@/test/fixtures/saved-week";
import { box, find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";
import {
  button,
  expectNoPanel,
  findDetails,
  findPanel,
  openAsteroid,
} from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const SEE = "See true scale";
const BACK = "Back to compressed view";
const TRUE_NOTE = "True-scale distances. Earth, Moon and asteroid enlarged.";
const COMPRESSED_NOTE =
  "Distances compressed. Paths look more curved than they are.";

const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];
const names = () => lastFrame().markers.map((m) => m.designation);
const rings = () => lastFrame().rings.map((ring) => ring.lunarDistances);
const press = (name: string) =>
  userEvent.click(page.getByRole("button", { name }));
const findBar = (name: string) =>
  find(page.getByRole("group", { name: `${name} at true scale` }));
const anyBar = () => page.getByRole("group", { name: /at true scale$/ });

/**
 * Waits until the scene has stopped moving. While it moves, it draws in every
 * animation frame. Counts those and not time, as a busy machine can pause them
 */
const still = async () => {
  const nextFrame = () =>
    new Promise((resolve) => requestAnimationFrame(resolve));
  const countDraws = () => vi.mocked(drawFrame).mock.calls.length;
  await vi.waitFor(
    async () => {
      const before = countDraws();
      await nextFrame();
      await nextFrame();
      expect(countDraws()).toBe(before);
    },
    { interval: 100, timeout: 4000 }
  );
};

const expectTrueScale = async () => {
  await find(page.getByText(TRUE_NOTE));
  await expect.poll(() => rings()).toEqual([1]);
  await still();
  expect(names()).toHaveLength(1);
};
const expectCompressed = async () => {
  await find(page.getByText(COMPRESSED_NOTE));
  await expect.poll(() => rings()).toEqual([1, 5, 20, 60]);
  await still();
  expect(names()).toHaveLength(34);
};

describe("True scale", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    vi.mocked(drawFrame).mockClear();
  });
  afterEach(() => page.viewport(414, 896));

  describe("on desktop", () => {
    beforeEach(() => page.viewport(...DESKTOP));

    it("shows one asteroid's whole week with Earth and the Moon, in frame", async () => {
      const { address } = await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      // Selecting an asteroid never opens it
      await expectCompressed();

      await press(SEE);

      await expectTrueScale();
      expect(names()).toEqual(["2026 YP"]);
      const { paths, moonPath, moon, earth, size } = lastFrame();
      const drawer = box(page.getByRole("dialog"));
      const scene = box(page.getByRole("img", { name: /at true scale/ }));
      for (const { x, y } of [...paths[0].points, ...moonPath, moon, earth]) {
        expect(x).toBeGreaterThan(0);
        expect(scene.left + x).toBeLessThan(drawer.left);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(size.height);
      }
      expect(address()).toBe("/?asteroid=2026-YP");
      expect(findLowContrastText()).toEqual([]);
    });

    it("zooms in towards the asteroid, and fits everything again", async () => {
      await renderApp("/?asteroid=2026-XO9");
      await findDetails("2026 XO9");
      await press("Zoom in");
      await still();
      const compressedZoom = lastFrame().zoom;
      await press(SEE);
      await expectTrueScale();
      expect(lastFrame().zoom).toBe(1);
      const drawer = box(page.getByRole("dialog"));
      const view = box(page.getByRole("group", { name: "View" }));
      const scene = box(page.getByRole("img", { name: /at true scale/ }));
      const middle = (view.right + drawer.left) / 2 - scene.left;

      for (let i = 0; i < 12; i++) await press("Zoom in");
      await still();

      const { markers, earth, zoom } = lastFrame();
      // Further than the compressed view goes
      expect(zoom).toBeGreaterThan(20);
      expect(Math.abs(markers[0].x - middle)).toBeLessThan(20);
      expect(Math.hypot(earth.x - middle, earth.y)).toBeGreaterThan(500);

      await press(BACK);
      await expectCompressed();
      expect(lastFrame().zoom).toBeCloseTo(compressedZoom);
    });

    it("keeps the time shown, and the timeline works", async () => {
      await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      await press("Go to closest approach");
      await press(SEE);
      await expectTrueScale();
      const clock = () =>
        page.getByTestId("timeline-clock").element().textContent;
      expect(clock()).toContain("Dec 27, 10:04 UTC");

      const before = lastFrame().markers[0];
      await press("Play");
      await expect.poll(() => clock()).toContain("Dec 27, 14:00");
      await press("Pause");
      expect(lastFrame().markers[0].x).not.toBeCloseTo(before.x, 0);
      expect(lastFrame().markers).toHaveLength(1);
    });

    it("returns with the button, with Back, or by closing the details", async () => {
      const { goBack, address } = await renderApp();
      await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();
      // The same button, so the focus stays
      await expect
        .element(page.getByRole("button", { name: BACK }))
        .toHaveFocus();
      await press(BACK);
      await expectCompressed();
      await expect
        .element(page.getByRole("button", { name: SEE }))
        .toHaveFocus();

      await press(SEE);
      await expectTrueScale();
      await goBack();
      await expectCompressed();
      await findDetails("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("Close");
      await expectNoPanel();
      await expectCompressed();
      expect(address()).toBe("/");
    });

    it("still returns to the list with Back or from the header", async () => {
      const { goBack } = await renderApp();
      await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("All passes · 34");
      await findPanel("All passes");
      await expectCompressed();
      // The list is the first step, so Back leaves nothing open
      await goBack();
      await expectNoPanel();
    });

    it("closes for the next asteroid, and Back doesn't return to it", async () => {
      const { goBack } = await renderApp();
      const panel = await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();

      await userEvent.click(button(panel, "Next asteroid"));

      await findDetails("2026 YD");
      await expectCompressed();
      await goBack();
      await findPanel("All passes");
    });

    it("returns to the same asteroid after Forward", async () => {
      // Closing has emptied the step below
      const first = await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("Close");
      await expectNoPanel();
      await first.goForward();
      await expectTrueScale();
      await press(BACK);
      await expectCompressed();
      await findDetails("2026 YP");
      expect(first.address()).toBe("/?asteroid=2026-YP");
      await first.unmount();

      // The step below has the next asteroid
      const { goForward } = await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("Next asteroid");
      await findDetails("2026 YD");
      await goForward();
      await findDetails("2026 YP");
      await expectTrueScale();
      await press(BACK);
      await expectCompressed();
      await findDetails("2026 YP");
    });

    it("gives way to About, which Back closes", async () => {
      const { goBack } = await renderApp();
      await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("About");
      await findPanel("About");
      await expectCompressed();
      // As from the details in the compressed view
      await goBack();
      await findPanel("All passes");
      await goBack();
      await expectNoPanel();
    });

    it("gives way to About when the step below has it already", async () => {
      const { goBack, goForward } = await renderApp();
      await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await goBack();
      await expectCompressed();
      // Takes the place of the details, below true scale
      await press("About");
      await findPanel("About");
      await goForward();
      await expectTrueScale();

      await press("About");

      await expectCompressed();
      await findPanel("About");
    });

    it("closes when Close comes right after another step back", async () => {
      const { address } = await renderApp();
      const panel = await openAsteroid("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await act(() => {
        for (const name of [BACK, "Close"]) {
          (button(panel, name).element() as HTMLElement).click();
        }
      });
      await expectNoPanel();
      await expect.poll(() => address()).toBe("/");
      await expectCompressed();
      await expectNoPanel();
    });

    it("leaves no step behind when a link's asteroid is closed", async () => {
      const { address } = await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      await press(SEE);
      await expectTrueScale();
      await press("Close");
      await expectNoPanel();
      expect(address()).toBe("/");
    });

    it("keeps an uncertain path faint, with its note", async () => {
      await renderApp("/?asteroid=2020-AM");
      await findDetails("2020 AM");
      await press(SEE);
      await expectTrueScale();

      expect(lastFrame().paths[0].isUncertain).toBe(true);
      expect(lastFrame().markers[0].isUncertain).toBe(true);
      const note = page.getByText(/^Uncertain path\. JPL's best/);
      await expect.element(note).toBeVisible();
      // All of it is beside the drawer, also in the narrowest desktop window
      await page.viewport(1100, 700);
      const drawer = page.getByRole("dialog");
      await expect
        .poll(() => box(note).right)
        .toBeLessThanOrEqual(box(drawer).left);
      expect(box(page.getByText(TRUE_NOTE)).right).toBeLessThanOrEqual(
        box(drawer).left
      );
    });

    it("isn't offered without a path", async () => {
      worker.use(closeApproaches(weekWithoutPaths("2026 YP")));
      await renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");
      await expect
        .element(panel.getByRole("button", { name: SEE }))
        .not.toBeInTheDocument();
    });

    it("straightens the path gradually, or at once with reduced motion", async () => {
      const scales = async () => {
        const { unmount } = await renderApp("/?asteroid=2026-XO9");
        await findDetails("2026 XO9");
        await still();
        vi.mocked(drawFrame).mockClear();
        await press(SEE);
        await expectTrueScale();
        // The Moon's ring shrinks, as 2026 XO9 is much further away
        const seen = vi
          .mocked(drawFrame)
          .mock.calls.map(([, frame]) => frame.rings[0].points[0].y.toFixed(2));
        await unmount();
        return new Set(seen).size;
      };

      expect(await scales()).toBeGreaterThan(3);
      await setReducedMotion(true);
      // Before and after: a draw can come between them
      expect(await scales()).toBeLessThanOrEqual(2);
    });

    it("turns around halfway, in both directions", async () => {
      await renderApp("/?asteroid=2026-XO9");
      await findDetails("2026 XO9");
      await press("Zoom in");
      await still();
      const compressedZoom = lastFrame().zoom;
      // Faster than `press`, so the scene hasn't arrived yet
      const pressAtOnce = (name: string) =>
        fire(page.getByRole("button", { name }), "click");
      const frames = () =>
        vi.mocked(drawFrame).mock.calls.map(([, frame]) => frame);

      vi.mocked(drawFrame).mockClear();
      await pressAtOnce(SEE);
      await expect.poll(() => rings()).toEqual([1]);
      await pressAtOnce(BACK);
      await expectCompressed();
      // Earth only has its name once true scale has arrived
      expect(frames().every(({ earth }) => earth.label === null)).toBe(true);
      expect(lastFrame().zoom).toBeCloseTo(compressedZoom);

      await press(SEE);
      await expectTrueScale();
      vi.mocked(drawFrame).mockClear();
      await pressAtOnce(BACK);
      await expect.poll(() => lastFrame().earth.label).toBeNull();
      await pressAtOnce(SEE);
      await expectTrueScale();
      expect(frames().every((frame) => frame.rings.length === 1)).toBe(true);
      expect(lastFrame().zoom).toBe(1);

      // To the zoom from before the first time, not from halfway
      await press(BACK);
      await expectCompressed();
      expect(lastFrame().zoom).toBeCloseTo(compressedZoom);
    });

    it("stops the rotation when it opens", async () => {
      await renderApp("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      await still();
      await press("Start rotation");
      await press(SEE);
      await find(page.getByText(TRUE_NOTE));
      await expect
        .element(page.getByRole("button", { name: "Start rotation" }))
        .toBeVisible();
    });
  });

  describe("on a phone", () => {
    beforeEach(() => page.viewport(...MOBILE));

    const open = async (name = "2026 YP") => {
      await findDetails(name);
      await press(SEE);
      const bar = await findBar(name);
      await expectNoPanel();
      return bar;
    };

    it("shrinks the sheet to a bar, clear of the path and the timeline", async () => {
      await renderApp("/?asteroid=2026-YP");
      const bar = await open();
      await expectTrueScale();

      await expect.element(bar).toHaveFocus();
      const scene = box(page.getByRole("img", { name: /at true scale/ }));
      const timeline = box(page.getByRole("group", { name: "Timeline" }));
      expect(box(bar).top).toBeGreaterThanOrEqual(scene.bottom - 1);
      expect(box(bar).bottom).toBeLessThanOrEqual(timeline.top + 1);
      for (const { x, y } of lastFrame().paths[0].points) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(scene.width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(scene.height);
      }
      await press("Play");
      await press("Pause");
      expect(document.documentElement.scrollWidth).toBe(MOBILE[0]);
      expect(document.documentElement.scrollHeight).toBe(MOBILE[1]);
      expect(findLowContrastText()).toEqual([]);
    });

    it("opens the details from the bar, and shrinks them again", async () => {
      await renderApp("/?asteroid=2026-YP");
      await open();
      await press("Details");

      const panel = await findDetails("2026 YP");
      await expect.element(anyBar()).not.toBeInTheDocument();
      await expectTrueScale();
      await expect.element(button(panel, BACK)).toBeVisible();

      await userEvent.click(button(panel, "Minimize"));
      await expectNoPanel();
      await expect.element(await findBar("2026 YP")).toHaveFocus();

      // Pulled down, it shrinks as well
      await press("Details");
      const again = await findDetails("2026 YP");
      await userEvent.dragAndDrop(
        again.getByTestId("sheet-bar"),
        document.documentElement,
        {
          sourcePosition: { x: 60, y: 20 },
          targetPosition: { x: 60, y: box(again).top + 220 },
        }
      );
      await expectNoPanel();
      await findBar("2026 YP");
      await expectTrueScale();
    });

    it("returns to the details in the compressed view", async () => {
      const { goBack } = await renderApp("/?asteroid=2026-YP");
      await open();
      await press("Compressed view");
      await findDetails("2026 YP");
      await expect.element(anyBar()).not.toBeInTheDocument();
      await expectCompressed();

      await open();
      await goBack();
      await findDetails("2026 YP");
      await expectCompressed();

      // It starts as a bar each time
      await open();
      await press("Details");
      await userEvent.click(button(await findDetails("2026 YP"), "Close"));
      await expectNoPanel();
      await expect.element(anyBar()).not.toBeInTheDocument();
      await expectCompressed();
    });

    it("ends when new data has no path for it", async () => {
      const { goBack } = await renderApp();
      await openAsteroid("2026 YP");
      await open();
      worker.use(closeApproaches(weekWithoutPaths("2026 YP")));
      // The page looks for new data again when someone returns to it
      await act(() => {
        vi.setSystemTime(Date.now() + 31 * 60_000);
        window.dispatchEvent(new Event("visibilitychange"));
      });

      await expect.element(anyBar()).not.toBeInTheDocument();
      await expect.poll(() => names()).toHaveLength(33);
      await findDetails("2026 YP");
      // Nothing is left of it in the history
      await goBack();
      await findPanel("All passes");
    });

    it("fits the narrowest phones", async () => {
      await page.viewport(320, 640);
      await renderApp("/?asteroid=2026-YP");
      const bar = await open();
      expect(bar.element().scrollWidth).toBe(320);
      await press("Details");
      const panel = await findDetails("2026 YP");
      expect(panel.element().scrollWidth).toBe(320);
      expect(box(button(panel, "Close")).right).toBeLessThanOrEqual(320);
    });
  });
});
