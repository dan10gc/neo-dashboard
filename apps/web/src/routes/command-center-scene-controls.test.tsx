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
import { fire } from "@/test/events";
import { box, find } from "@/test/locators";
import { expectNoPanel, findPanel, openAsteroid } from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const LAYOUTS = [
  { layout: "desktop", viewport: DESKTOP },
  { layout: "a phone", viewport: MOBILE },
];
const VIEW_BUTTONS = [
  "Turn left",
  "Turn right",
  "Tilt up",
  "Tilt down",
  "Zoom in",
  "Zoom out",
  "Reset view",
];

const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];
const markerOf = (designation: string) =>
  lastFrame().markers.find((m) => m.designation === designation)!;
/** Every marker's place, which changes with any turn or tilt */
const places = () => lastFrame().markers.map(({ x, y }) => [x, y]);

const findDrawnScene = async () => {
  const scene = await find(
    page.getByRole("img", {
      name: /asteroids? passing Earth/,
    })
  );
  await expect.poll(() => drawFrame).toHaveBeenCalled();
  return scene;
};
const press = (name: string) =>
  userEvent.click(page.getByRole("button", { name }));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const expectRotating = async () => {
  await expect
    .element(page.getByRole("button", { name: "Pause rotation" }))
    .toBeVisible();
  const before = places();
  await expect.poll(() => places()).not.toEqual(before);
};
/** Once any turn has ended */
const expectStopped = async () => {
  await find(page.getByRole("button", { name: "Start rotation" }));
  await wait(700);
  const before = places();
  await wait(200);
  expect(places()).toEqual(before);
};

describe("Command center scene controls", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    vi.mocked(drawFrame).mockClear();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  describe("rotation", () => {
    it.each(LAYOUTS)(
      "turns by itself until it's paused on $layout",
      async ({ viewport }) => {
        await page.viewport(...viewport);
        await renderApp();
        await findDrawnScene();
        await expectRotating();

        await press("Pause rotation");
        await expectStopped();

        await press("Start rotation");
        await expectRotating();
      }
    );

    it("stops on a drag, but not on a tap or a zoom", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      await renderApp();
      const scene = await findDrawnScene();
      const at = { pointerId: 1, button: 0, clientY: 200 };

      await fire(scene, "wheel", { deltaY: -50 });
      await fire(scene, "pointerdown", { ...at, clientX: 200 });
      await fire(scene, "pointermove", { ...at, clientX: 203 });
      await fire(scene, "pointerup", { ...at, clientX: 203 });
      await expectRotating();

      await fire(scene, "pointerdown", { ...at, clientX: 200 });
      await fire(scene, "pointermove", { ...at, clientX: 260 });
      await fire(scene, "pointerup", { ...at, clientX: 260 });
      await expectStopped();
    });

    it("goes on after a pinch, whichever finger leaves first", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      await renderApp();
      const scene = await findDrawnScene();
      const at = (pointerId: number, clientX: number) => ({
        pointerId,
        clientX,
        clientY: 200,
        button: 0,
      });

      await fire(scene, "pointerdown", at(1, 150));
      await fire(scene, "pointerdown", at(2, 250));
      await fire(scene, "pointermove", at(2, 300));
      await fire(scene, "pointerup", at(1, 150));
      await fire(scene, "pointermove", at(2, 320));
      await fire(scene, "pointerup", at(2, 320));
      await expect.poll(() => lastFrame().zoom).toBeCloseTo(1.5);
      await expectRotating();
    });

    it("waits while a sheet covers the pause button", async () => {
      await page.viewport(...MOBILE);
      // Not in the week, so no asteroid is selected
      await renderApp("/?asteroid=2020-AA");
      const panel = await findPanel("Asteroid 2020 AA");
      await expect.poll(() => drawFrame).toHaveBeenCalled();
      await wait(700);
      const before = places();
      await wait(200);
      expect(places()).toEqual(before);

      await userEvent.click(panel.getByRole("button", { name: "Close" }));
      await expectNoPanel();
      await expectRotating();
    });

    it.each(["Turn left", "Turn right", "Tilt up", "Tilt down"])(
      "stops on %s",
      async (name) => {
        await page.viewport(...DESKTOP);
        await renderApp();
        await findDrawnScene();
        await press(name);
        await expectStopped();
      }
    );

    it.each(["Zoom in", "Zoom out", "Reset view"])(
      "goes on after %s",
      async (name) => {
        await page.viewport(...DESKTOP);
        await renderApp();
        await findDrawnScene();
        await press(name);
        await wait(700);
        await expectRotating();
      }
    );

    it("stops on selecting an asteroid, and stays stopped after it closes", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = await renderApp();
      await findDrawnScene();
      await openAsteroid("2026 XO9");
      await expectStopped();

      await goBack();
      await goBack();
      await expectStopped();
    });

    it("stops when the open asteroid is tapped again", async () => {
      await page.viewport(...DESKTOP);
      await renderApp("/?asteroid=2026-XO9");
      const scene = await findDrawnScene();
      await expectStopped();
      await press("Start rotation");
      await expectRotating();

      const { x, y } = markerOf("2026 XO9");
      await userEvent.click(scene, { position: { x, y } });
      await expectStopped();
    });
  });

  describe("view buttons", () => {
    it("are on the page on desktop, and behind View on phones", async () => {
      await page.viewport(...DESKTOP);
      const { unmount } = await renderApp();
      await findDrawnScene();
      for (const name of VIEW_BUTTONS) {
        await expect.element(page.getByRole("button", { name })).toBeVisible();
      }
      await expect
        .element(page.getByRole("button", { name: "View" }))
        .not.toBeInTheDocument();
      await unmount();

      await page.viewport(...MOBILE);
      await renderApp();
      await findDrawnScene();
      await expect
        .element(page.getByRole("button", { name: "Turn left" }))
        .not.toBeInTheDocument();

      await press("View");
      const view = await find(page.getByRole("dialog", { name: "View" }));
      for (const name of VIEW_BUTTONS) {
        const button = view
          .getByRole("button", { name })
          .element() as HTMLElement;
        // Without the scale that it opens with
        expect(button.offsetWidth).toBeGreaterThanOrEqual(44);
        expect(button.offsetHeight).toBeGreaterThanOrEqual(44);
      }
      expect(findLowContrastText()).toEqual([]);

      // It stays open, to press more than once
      await press("Zoom in");
      await press("Zoom in");
      await expect.poll(() => lastFrame().zoom).toBeGreaterThan(1.5);
    });

    it("turn, tilt, zoom and reset the view", async () => {
      await setReducedMotion(true);
      await page.viewport(...DESKTOP);
      await renderApp();
      await findDrawnScene();
      const start = places();
      const nearest = () =>
        lastFrame().markers.reduce((a, b) => (a.depth > b.depth ? a : b));

      // The near side goes where the button says
      const { designation, x } = nearest();
      await press("Turn right");
      await expect.poll(() => markerOf(designation).x).toBeGreaterThan(x);
      await press("Turn left");
      await expect.poll(() => markerOf(designation).x).toBeCloseTo(x);
      await press("Turn left");
      await expect.poll(() => markerOf(designation).x).toBeLessThan(x);

      const { designation: near, y } = nearest();
      await press("Tilt up");
      await expect.poll(() => markerOf(near).y).toBeLessThan(y);
      await press("Tilt down");
      await press("Tilt down");
      await expect.poll(() => markerOf(near).y).toBeGreaterThan(y);

      await press("Zoom in");
      await expect.poll(() => lastFrame().zoom).toBeGreaterThan(1);
      await press("Zoom out");
      await press("Zoom out");
      await expect.poll(() => lastFrame().zoom).toBeLessThan(1);

      await press("Reset view");
      await expect.poll(() => lastFrame().zoom).toBe(1);
      places().forEach(([x, y], i) => {
        expect(x).toBeCloseTo(start[i][0]);
        expect(y).toBeCloseTo(start[i][1]);
      });
    });

    it("finish their turn when the details close", async () => {
      await page.viewport(...DESKTOP);
      await renderApp();
      await findDrawnScene();
      await press("Pause rotation");
      const start = places();
      const panel = await openAsteroid("2026 VX3");
      await wait(700);

      const close = panel.getByRole("button", { name: "Close" });
      // A real click takes longer, and the turn could end before the second one
      await fire(page.getByRole("button", { name: "Reset view" }), "click");
      await wait(50);
      await fire(close, "click");
      await expectNoPanel();
      await wait(700);
      places().forEach(([x, y], i) => {
        // It had turned a little before the pause
        expect(Math.abs(x - start[i][0])).toBeLessThan(25);
        expect(Math.abs(y - start[i][1])).toBeLessThan(25);
      });
    });

    it("work by keyboard, and count every press of a fast series", async () => {
      await page.viewport(...DESKTOP);
      await renderApp();
      await findDrawnScene();

      page.getByRole("button", { name: "Zoom in" }).element().focus();
      await userEvent.keyboard("{Enter}{Enter} ");
      await expect.poll(() => lastFrame().zoom).toBeCloseTo(1.3 ** 3);
    });
  });

  describe("with reduced motion", () => {
    it("starts paused, and can still be started", async () => {
      await setReducedMotion(true);
      await renderApp();
      await findDrawnScene();
      await expectStopped();

      await press("Start rotation");
      await expectRotating();
    });

    it("stops when it's turned on during the visit", async () => {
      await renderApp();
      await findDrawnScene();
      await expectRotating();
      await setReducedMotion(true);
      await expectStopped();
    });

    it("moves the view at once, and otherwise gradually", async () => {
      await page.viewport(...DESKTOP);
      const zooms = async () => {
        const { unmount } = await renderApp();
        await findDrawnScene();
        vi.mocked(drawFrame).mockClear();
        await press("Zoom in");
        await expect.poll(() => lastFrame().zoom).toBe(1.3);
        const seen = vi
          .mocked(drawFrame)
          .mock.calls.map(([, { zoom }]) => zoom)
          .filter((zoom) => zoom !== 1);
        await unmount();
        return new Set(seen).size;
      };

      expect(await zooms()).toBeGreaterThan(3);
      await setReducedMotion(true);
      expect(await zooms()).toBe(1);
    });

    it("says why in About", async () => {
      const reason =
        "Your device asks for reduced motion, so the view doesn't turn by itself.";
      const { unmount } = await renderApp();
      await userEvent.click(
        await find(page.getByRole("button", { name: "About" }))
      );
      await find((await findPanel("About")).getByText("Units"));
      await expect.element(page.getByText(reason)).not.toBeInTheDocument();
      await unmount();

      await setReducedMotion(true);
      await renderApp();
      await userEvent.click(
        await find(page.getByRole("button", { name: "About" }))
      );
      await expect.element(page.getByText(reason)).toBeVisible();
    });
  });

  it("keeps the pause button clear of the drawer", async () => {
    await page.viewport(1100, 700);
    await renderApp();
    await findDrawnScene();
    const panel = await openAsteroid("2026 XO9");

    const pause = page.getByRole("button", { name: "Start rotation" });
    expect(box(pause).right).toBeLessThan(box(panel).left);
  });

  it.each(LAYOUTS)(
    "starts with every asteroid clear of the rest of the page on $layout",
    async ({ viewport }) => {
      // So that each press turns at once
      await setReducedMotion(true);
      await page.viewport(...viewport);
      await renderApp();
      const scene = await findDrawnScene();
      const sceneBox = box(scene);
      const controls = page
        .getByRole("button")
        .elements()
        .filter((button) => scene.element().parentElement!.contains(button))
        .map(box);
      expect(controls.length).toBeGreaterThanOrEqual(3);
      if (viewport === MOBILE) await press("View");

      // Once around, 15 degrees at a time
      for (let turned = 0; turned < 24; turned++) {
        const before = places();
        await press("Turn right");
        await expect.poll(() => places()).not.toEqual(before);

        const { markers, size } = lastFrame();
        expect(markers).toHaveLength(34);
        for (const { designation, x, y } of markers) {
          const isInScene =
            x > 10 && y > 10 && x < size.width - 10 && y < size.height - 10;
          const isCovered = controls.some(
            ({ left, right, top, bottom }) =>
              sceneBox.left + x > left - 10 &&
              sceneBox.left + x < right + 10 &&
              sceneBox.top + y > top - 10 &&
              sceneBox.top + y < bottom + 10
          );
          expect({ designation, isInScene, isCovered }).toEqual({
            designation,
            isInScene: true,
            isCovered: false,
          });
        }
      }
    }
  );
});
