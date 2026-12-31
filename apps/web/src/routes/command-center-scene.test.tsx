import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { drawFrame } from "@/features/command-center/scene/draw-frame";
import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { savedWeek, weekWithoutPaths } from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const NOTE = "Distances compressed. Paths look more curved than they are.";

const findScene = () =>
  screen.findByRole("img", { name: /asteroids? passing Earth/ });
const queryScene = () =>
  screen.queryByRole("img", { name: /asteroids? passing Earth/ });

/** What the scene was last given to draw */
const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];

/** Waits for the scene to load and draw */
const findDrawnScene = async () => {
  const scene = await findScene();
  await waitFor(() => expect(drawFrame).toHaveBeenCalled());
  return scene;
};

describe("Command center scene", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    vi.mocked(drawFrame).mockClear();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])("draws every asteroid of the week on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    renderApp();
    const scene = await findDrawnScene();

    const { markers, paths, size, rings } = lastFrame();
    expect(markers.map(({ designation }) => designation)).toEqual(
      savedWeek.passes.map(({ designation }) => designation)
    );
    expect(
      markers.filter(({ kind }) => kind === "pha").map((m) => m.designation)
    ).toEqual(
      savedWeek.passes.filter((p) => p.isPha).map((p) => p.designation)
    );
    expect(paths).toHaveLength(34);
    expect(rings.map(({ lunarDistances }) => lunarDistances)).toEqual([
      1, 5, 20, 60,
    ]);

    // It fills the space it has, and the page still fits the window
    const { width, height } = scene.getBoundingClientRect();
    expect(size.width).toBeCloseTo(width, 0);
    expect(size.height).toBeCloseTo(height, 0);
    expect(document.documentElement.scrollHeight).toBe(viewport[1]);
    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    expect(findLowContrastText()).toEqual([]);
  });

  it("isn't blank", async () => {
    renderApp();
    const scene = (await findDrawnScene()) as HTMLCanvasElement;

    const { data } = scene
      .getContext("2d")!
      .getImageData(0, 0, scene.width, scene.height);
    const colors = new Set(new Uint32Array(data.buffer));
    expect(colors.size).toBeGreaterThan(100);
  });

  it("is one image with a summary, and has no tab stop", async () => {
    renderApp();
    const scene = await findDrawnScene();

    expect(scene).toHaveAccessibleName(
      "34 asteroids passing Earth, Dec 26 to Jan 1. Closest: 2026 YP, 1.4 LD on Dec 27. Open All passes for the full list."
    );
    expect(scene.tabIndex).toBe(-1);
  });

  it("moves with the time while the page is open", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    renderApp();
    await findDrawnScene();
    const before = lastFrame().moon;

    act(() => vi.advanceTimersByTime(60 * 60_000));

    // Not `waitFor`, which needs the real setInterval
    await expect.poll(() => lastFrame().moon.x).not.toBe(before.x);
  });

  it("draws again when its size changes", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    await findDrawnScene();

    await act(() => page.viewport(500, 700));

    await waitFor(() => expect(lastFrame().size.width).toBe(500));
  });

  describe("moving the view", () => {
    beforeEach(() => {
      // The events below have no real pointer to capture
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
    });

    const pointer = (pointerId: number, clientX: number, clientY: number) => ({
      pointerId,
      clientX,
      clientY,
      button: 0,
    });
    const xOf = (designation: string) =>
      lastFrame().markers.find((m) => m.designation === designation)!.x;

    it("turns by dragging, and stops when the pointer is up", async () => {
      renderApp();
      const scene = await findDrawnScene();
      const before = xOf("5693");

      fireEvent.pointerDown(scene, pointer(1, 200, 200));
      fireEvent.pointerMove(scene, pointer(1, 260, 200));
      await waitFor(() => expect(xOf("5693")).not.toBe(before));
      const turned = xOf("5693");

      fireEvent.pointerUp(scene, pointer(1, 260, 200));
      const draws = vi.mocked(drawFrame).mock.calls.length;
      fireEvent.pointerMove(scene, pointer(1, 320, 200));
      await new Promise(requestAnimationFrame);
      expect(vi.mocked(drawFrame).mock.calls).toHaveLength(draws);
      expect(xOf("5693")).toBe(turned);
    });

    it("zooms by pinching, without turning", async () => {
      renderApp();
      const scene = await findDrawnScene();
      const ringBefore = lastFrame().rings[0].points[0];
      const { x: centerX } = lastFrame().earth;

      fireEvent.pointerDown(scene, pointer(1, 150, 200));
      fireEvent.pointerDown(scene, pointer(2, 250, 200));
      fireEvent.pointerMove(scene, pointer(2, 350, 200));

      await waitFor(() => expect(lastFrame().zoom).toBeCloseTo(2));
      expect(lastFrame().rings[0].points[0].x - centerX).toBeCloseTo(
        (ringBefore.x - centerX) * 2
      );
    });

    it("doesn't jump after a third finger", async () => {
      renderApp();
      const scene = await findDrawnScene();

      fireEvent.pointerDown(scene, pointer(1, 150, 200));
      fireEvent.pointerDown(scene, pointer(2, 250, 200));
      fireEvent.pointerDown(scene, pointer(3, 200, 300));
      fireEvent.pointerMove(scene, pointer(2, 350, 200));
      fireEvent.pointerUp(scene, pointer(3, 200, 300));
      // From 200 to 220 apart
      fireEvent.pointerMove(scene, pointer(2, 370, 200));

      await waitFor(() => expect(lastFrame().zoom).toBeCloseTo(1.1));
    });

    it("zooms by scrolling, and keeps the scroll from the page", async () => {
      renderApp();
      const scene = await findDrawnScene();

      const wasNotPrevented = fireEvent.wheel(scene, { deltaY: -200 });
      expect(wasNotPrevented).toBe(false);
      await waitFor(() => expect(lastFrame().zoom).toBeGreaterThan(1));

      fireEvent.wheel(scene, { deltaY: 1000 });
      await waitFor(() => expect(lastFrame().zoom).toBeLessThan(1));
    });

    it("keeps touches from scrolling the page", async () => {
      renderApp();
      expect(await findDrawnScene()).toHaveStyle({ touchAction: "none" });
    });
  });

  it("always says that distances are compressed, and explains it", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    await findDrawnScene();

    await userEvent.click(screen.getByRole("button", { name: NOTE }));

    expect(
      await screen.findByRole("dialog", { name: "About the distances" })
    ).toHaveTextContent(
      "Space near Earth is stretched so close passes are easier to see. Direction and distance from Earth are correct when read against the rings, but the shapes of paths are not."
    );
    expect(screen.getByText(NOTE)).toBeVisible();
  });

  it("counts the asteroids without a path, and names the closest", async () => {
    worker.use(closeApproaches(weekWithoutPaths("5693")));
    const { unmount } = renderApp();
    await findDrawnScene();
    expect(screen.getByText("1 asteroid not drawn")).toBeVisible();
    expect(lastFrame().markers).toHaveLength(33);
    unmount();

    worker.use(closeApproaches(weekWithoutPaths("2026 YP")));
    renderApp();
    expect(
      await screen.findByText("Closest this week, 2026 YP, can't be drawn.")
    ).toBeVisible();
  });

  it("offers a reload when it crashes, and the rest of the page works", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(drawFrame).mockImplementationOnce(() => {
      throw new Error("Can't draw");
    });
    await page.viewport(...DESKTOP);
    renderApp();

    const message = await screen.findByText("The 3D view couldn't load");
    expect(
      within(message.closest("[role=alert]") as HTMLElement).getByRole(
        "button",
        { name: "Reload" }
      )
    ).toBeVisible();
    expect(queryScene()).toBeNull();
    expect(
      screen.getByRole("region", { name: "Close approach alert" })
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "All passes · 34" })
    );
    expect(
      await screen.findByRole("dialog", { name: "All passes" })
    ).toBeVisible();
  });
});
