import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
import { box, expectNoPanel, findPanel, openAsteroid } from "@/test/panels";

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
  const scene = await screen.findByRole("img", {
    name: /asteroids? passing Earth/,
  });
  await waitFor(() => expect(drawFrame).toHaveBeenCalled());
  return scene;
};
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const expectRotating = async () => {
  expect(screen.getByRole("button", { name: "Pause rotation" })).toBeVisible();
  const before = places();
  await waitFor(() => expect(places()).not.toEqual(before));
};
/** Once any turn has ended */
const expectStopped = async () => {
  await screen.findByRole("button", { name: "Start rotation" });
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
        renderApp();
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
      renderApp();
      const scene = await findDrawnScene();
      const at = { pointerId: 1, button: 0, clientY: 200 };

      fireEvent.wheel(scene, { deltaY: -50 });
      fireEvent.pointerDown(scene, { ...at, clientX: 200 });
      fireEvent.pointerMove(scene, { ...at, clientX: 203 });
      fireEvent.pointerUp(scene, { ...at, clientX: 203 });
      await expectRotating();

      fireEvent.pointerDown(scene, { ...at, clientX: 200 });
      fireEvent.pointerMove(scene, { ...at, clientX: 260 });
      fireEvent.pointerUp(scene, { ...at, clientX: 260 });
      await expectStopped();
    });

    it("goes on after a pinch, whichever finger leaves first", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      renderApp();
      const scene = await findDrawnScene();
      const at = (pointerId: number, clientX: number) => ({
        pointerId,
        clientX,
        clientY: 200,
        button: 0,
      });

      fireEvent.pointerDown(scene, at(1, 150));
      fireEvent.pointerDown(scene, at(2, 250));
      fireEvent.pointerMove(scene, at(2, 300));
      fireEvent.pointerUp(scene, at(1, 150));
      fireEvent.pointerMove(scene, at(2, 320));
      fireEvent.pointerUp(scene, at(2, 320));
      await waitFor(() => expect(lastFrame().zoom).toBeCloseTo(1.5));
      await expectRotating();
    });

    it("waits while a sheet covers the pause button", async () => {
      await page.viewport(...MOBILE);
      // Not in the week, so no asteroid is selected
      renderApp("/?asteroid=2020-AA");
      const panel = await findPanel("Asteroid 2020 AA");
      await waitFor(() => expect(drawFrame).toHaveBeenCalled());
      await wait(700);
      const before = places();
      await wait(200);
      expect(places()).toEqual(before);

      await userEvent.click(within(panel).getByRole("button", { name: "Close" }));
      await expectNoPanel();
      await expectRotating();
    });

    it.each(["Turn left", "Turn right", "Tilt up", "Tilt down"])(
      "stops on %s",
      async (name) => {
        await page.viewport(...DESKTOP);
        renderApp();
        await findDrawnScene();
        await press(name);
        await expectStopped();
      }
    );

    it.each(["Zoom in", "Zoom out", "Reset view"])(
      "goes on after %s",
      async (name) => {
        await page.viewport(...DESKTOP);
        renderApp();
        await findDrawnScene();
        await press(name);
        await wait(700);
        await expectRotating();
      }
    );

    it("stops on selecting an asteroid, and stays stopped after it closes", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = renderApp();
      await findDrawnScene();
      await openAsteroid("2026 XO9");
      await expectStopped();

      await goBack();
      await goBack();
      await expectStopped();
    });

    it("stops when the open asteroid is tapped again", async () => {
      await page.viewport(...DESKTOP);
      renderApp("/?asteroid=2026-XO9");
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
      const { unmount } = renderApp();
      await findDrawnScene();
      for (const name of VIEW_BUTTONS) {
        expect(screen.getByRole("button", { name })).toBeVisible();
      }
      expect(screen.queryByRole("button", { name: "View" })).toBeNull();
      unmount();

      await page.viewport(...MOBILE);
      renderApp();
      await findDrawnScene();
      expect(screen.queryByRole("button", { name: "Turn left" })).toBeNull();

      await press("View");
      const view = await screen.findByRole("dialog", { name: "View" });
      for (const name of VIEW_BUTTONS) {
        const button = within(view).getByRole("button", { name });
        // Without the scale that it opens with
        expect(button.offsetWidth).toBeGreaterThanOrEqual(44);
        expect(button.offsetHeight).toBeGreaterThanOrEqual(44);
      }
      expect(findLowContrastText()).toEqual([]);

      // It stays open, to press more than once
      await press("Zoom in");
      await press("Zoom in");
      await waitFor(() => expect(lastFrame().zoom).toBeGreaterThan(1.5));
    });

    it("turn, tilt, zoom and reset the view", async () => {
      await setReducedMotion(true);
      await page.viewport(...DESKTOP);
      renderApp();
      await findDrawnScene();
      const start = places();
      const nearest = () =>
        lastFrame().markers.reduce((a, b) => (a.depth > b.depth ? a : b));

      // The near side goes where the button says
      const { designation, x } = nearest();
      await press("Turn right");
      await waitFor(() => expect(markerOf(designation).x).toBeGreaterThan(x));
      await press("Turn left");
      await waitFor(() => expect(markerOf(designation).x).toBeCloseTo(x));
      await press("Turn left");
      await waitFor(() => expect(markerOf(designation).x).toBeLessThan(x));

      const { designation: near, y } = nearest();
      await press("Tilt up");
      await waitFor(() => expect(markerOf(near).y).toBeLessThan(y));
      await press("Tilt down");
      await press("Tilt down");
      await waitFor(() => expect(markerOf(near).y).toBeGreaterThan(y));

      await press("Zoom in");
      await waitFor(() => expect(lastFrame().zoom).toBeGreaterThan(1));
      await press("Zoom out");
      await press("Zoom out");
      await waitFor(() => expect(lastFrame().zoom).toBeLessThan(1));

      await press("Reset view");
      await waitFor(() => expect(lastFrame().zoom).toBe(1));
      places().forEach(([x, y], i) => {
        expect(x).toBeCloseTo(start[i][0]);
        expect(y).toBeCloseTo(start[i][1]);
      });
    });

    it("finish their turn when the details close", async () => {
      await page.viewport(...DESKTOP);
      renderApp();
      await findDrawnScene();
      await press("Pause rotation");
      const start = places();
      const panel = await openAsteroid("2026 VX3");
      await wait(700);

      const close = within(panel).getByRole("button", { name: "Close" });
      fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
      await wait(50);
      fireEvent.click(close);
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
      renderApp();
      await findDrawnScene();

      screen.getByRole("button", { name: "Zoom in" }).focus();
      await userEvent.keyboard("{Enter}{Enter} ");
      await waitFor(() => expect(lastFrame().zoom).toBeCloseTo(1.3 ** 3));
    });
  });

  describe("with reduced motion", () => {
    it("starts paused, and can still be started", async () => {
      await setReducedMotion(true);
      renderApp();
      await findDrawnScene();
      await expectStopped();

      await press("Start rotation");
      await expectRotating();
    });

    it("stops when it's turned on during the visit", async () => {
      renderApp();
      await findDrawnScene();
      await expectRotating();
      await setReducedMotion(true);
      await expectStopped();
    });

    it("moves the view at once, and otherwise gradually", async () => {
      await page.viewport(...DESKTOP);
      const zooms = async () => {
        const { unmount } = renderApp();
        await findDrawnScene();
        vi.mocked(drawFrame).mockClear();
        await press("Zoom in");
        await waitFor(() => expect(lastFrame().zoom).toBe(1.3));
        const seen = vi
          .mocked(drawFrame)
          .mock.calls.map(([, { zoom }]) => zoom)
          .filter((zoom) => zoom !== 1);
        unmount();
        return new Set(seen).size;
      };

      expect(await zooms()).toBeGreaterThan(3);
      await setReducedMotion(true);
      expect(await zooms()).toBe(1);
    });

    it("says why in About", async () => {
      const reason =
        "Your device asks for reduced motion, so the view doesn't turn by itself.";
      const { unmount } = renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "About" }));
      await within(await findPanel("About")).findByText("Units");
      expect(screen.queryByText(reason)).toBeNull();
      unmount();

      await setReducedMotion(true);
      renderApp();
      await userEvent.click(await screen.findByRole("button", { name: "About" }));
      expect(await screen.findByText(reason)).toBeVisible();
    });
  });

  it("keeps the pause button clear of the drawer", async () => {
    await page.viewport(1100, 700);
    renderApp();
    await findDrawnScene();
    const panel = await openAsteroid("2026 XO9");

    const pause = screen.getByRole("button", { name: "Start rotation" });
    expect(box(pause).right).toBeLessThan(box(panel).left);
  });

  it.each(LAYOUTS)(
    "starts with every asteroid clear of the rest of the page on $layout",
    async ({ viewport }) => {
      // So that each press turns at once
      await setReducedMotion(true);
      await page.viewport(...viewport);
      renderApp();
      const scene = await findDrawnScene();
      const sceneBox = box(scene);
      const controls = screen
        .getAllByRole("button")
        .filter((button) => scene.parentElement!.contains(button))
        .map(box);
      expect(controls.length).toBeGreaterThanOrEqual(3);
      if (viewport === MOBILE) await press("View");

      // Once around, 15 degrees at a time
      for (let turned = 0; turned < 24; turned++) {
        const before = places();
        await press("Turn right");
        await waitFor(() => expect(places()).not.toEqual(before));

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
