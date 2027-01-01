import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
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
import {
  savedPass,
  savedWeek,
  weekWithoutPaths,
} from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";
import {
  box,
  button,
  expectNoPanel,
  findDetails,
  findPanel,
  openAsteroid,
  openPasses,
} from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const NOTE = "Distances compressed. Paths look more curved than they are.";

const findScene = () =>
  screen.findByRole("img", { name: /asteroids? passing Earth/ });
const queryScene = () =>
  screen.queryByRole("img", { name: /asteroids? passing Earth/ });

/** What the scene was last given to draw */
const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];

/** Waits for the scene to load and draw, and stops its rotation */
const findPausedScene = async () => {
  const scene = await findScene();
  await waitFor(() => expect(drawFrame).toHaveBeenCalled());
  const pause = screen.queryByRole("button", { name: "Pause rotation" });
  if (pause) await userEvent.click(pause);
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
    const scene = await findPausedScene();

    const { markers, paths, size, rings } = lastFrame();
    expect(markers.map(({ designation }) => designation)).toEqual(
      savedWeek.passes.map(({ designation }) => designation)
    );
    expect(
      markers.filter(({ kind }) => kind === "pha").map((m) => m.designation)
    ).toEqual(
      savedWeek.passes.filter((p) => p.isPha).map((p) => p.designation)
    );
    // 16 are far out, and show their path when selected
    expect(paths).toHaveLength(18);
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
    const scene = (await findPausedScene()) as HTMLCanvasElement;

    const { data } = scene
      .getContext("2d")!
      .getImageData(0, 0, scene.width, scene.height);
    const colors = new Set(new Uint32Array(data.buffer));
    expect(colors.size).toBeGreaterThan(100);
  });

  it("is one image with a summary, and has no tab stop", async () => {
    renderApp();
    const scene = await findPausedScene();

    expect(scene).toHaveAccessibleName(
      "34 asteroids passing Earth, Dec 26 to Jan 1. Closest: 2026 YP, 1.4 LD on Dec 27. Open All passes for the full list."
    );
    expect(scene.tabIndex).toBe(-1);
  });

  it("moves with the time while the page is open", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    renderApp();
    await findPausedScene();
    const before = lastFrame().moon;

    act(() => {
      vi.advanceTimersByTime(60 * 60_000);
    });

    // Not `waitFor`, which needs the real setInterval
    await expect.poll(() => lastFrame().moon.x).not.toBe(before.x);
  });

  it("draws again when its size changes", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    await findPausedScene();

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
      const scene = await findPausedScene();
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
      const scene = await findPausedScene();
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
      const scene = await findPausedScene();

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
      const scene = await findPausedScene();

      const wasNotPrevented = fireEvent.wheel(scene, { deltaY: -200 });
      expect(wasNotPrevented).toBe(false);
      await waitFor(() => expect(lastFrame().zoom).toBeGreaterThan(1));

      fireEvent.wheel(scene, { deltaY: 1000 });
      await waitFor(() => expect(lastFrame().zoom).toBeLessThan(1));
    });

    it("keeps touches from scrolling the page", async () => {
      renderApp();
      expect(await findPausedScene()).toHaveStyle({ touchAction: "none" });
    });
  });

  describe("selecting", () => {
    const markerOf = (designation: string) =>
      lastFrame().markers.find((m) => m.designation === designation)!;
    const selected = () =>
      lastFrame().markers.flatMap((m) => (m.isSelected ? m.designation : []));

    /** Waits until the scene has stopped turning */
    const still = async () => {
      let calls = -1;
      await waitFor(
        () => {
          const before = calls;
          calls = vi.mocked(drawFrame).mock.calls.length;
          expect(calls).toBe(before);
        },
        { interval: 100, timeout: 3000 }
      );
    };

    /** A real click or tap, at a place in the scene */
    const tapAt = (scene: HTMLElement, { x, y }: { x: number; y: number }) =>
      userEvent.click(scene, { position: { x, y } });

    /** A place where a tap means only this asteroid */
    const placeOf = (designation: string) => {
      const { x, y } = markerOf(designation);
      for (let angle = 0; angle < 2 * Math.PI; angle += 0.1) {
        for (const distance of [0, 8, 16, 22]) {
          const place = {
            x: x + distance * Math.cos(angle),
            y: y + distance * Math.sin(angle),
          };
          // Over the 24px of a tap, as a click moves to a whole pixel
          const near = lastFrame().markers.filter(
            (m) => Math.hypot(m.x - place.x, m.y - place.y) < 27
          );
          if (near.length === 1) return place;
        }
      }
      throw new Error(`${designation} is never alone`);
    };

    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "a phone", viewport: MOBILE },
    ])(
      "opens an asteroid with a tap on $layout, and Back closes it",
      async ({ viewport }) => {
        await page.viewport(...viewport);
        const { goBack, address } = renderApp();
        const scene = await findPausedScene();

        await tapAt(scene, placeOf("2026 XO9"));

        await findDetails("2026 XO9");
        expect(address()).toBe("/?asteroid=2026-XO9");
        await waitFor(() => expect(selected()).toEqual(["2026 XO9"]));
        expect(markerOf("2026 XO9").label?.text).toBe("2026 XO9");

        await goBack();
        await expectNoPanel();
        await waitFor(() => expect(selected()).toEqual([]));
        expect(address()).toBe("/");
      }
    );

    it("does nothing for a tap on empty space, or a drag", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      renderApp();
      const scene = await findPausedScene();
      const { left, top } = scene.getBoundingClientRect();
      const { x, y } = placeOf("5693");
      const at = { pointerId: 1, button: 0, clientX: left + x, clientY: top + y };

      await tapAt(scene, { x: 3, y: 3 });
      fireEvent.pointerDown(scene, { ...at, clientX: at.clientX - 40 });
      fireEvent.pointerMove(scene, at);
      fireEvent.pointerUp(scene, at);
      fireEvent.click(scene, at);

      await still();
      await expectNoPanel();
    });

    /** 2026 XO9, and 2026 YD in the same place */
    const showTwoTogether = () => {
      const [first, second] = [savedPass("2026 XO9"), savedPass("2026 YD")];
      worker.use(
        closeApproaches({
          ...savedWeek,
          passes: [first, { ...second, path: first.path }],
        })
      );
    };

    it("asks which one when a tap could mean several", async () => {
      showTwoTogether();
      const { address } = renderApp();
      const scene = await findPausedScene();
      await tapAt(scene, markerOf("2026 XO9"));

      const question = await screen.findByRole("dialog", {
        name: "Which one?",
      });
      const options = within(question).getAllByRole("button");
      expect(options.map((option) => option.textContent)).toEqual([
        "2026 XO9 7.5 LD 0.0193 AU",
        "2026 YD 13.6 LD 0.0349 AU",
      ]);
      expect(options[0]).toHaveFocus();
      expect(findLowContrastText()).toEqual([]);
      expect(address()).toBe("/");

      await userEvent.click(options[1]);
      await findDetails("2026 YD");
      expect(selected()).toEqual(["2026 YD"]);
      expect(screen.queryByRole("dialog", { name: "Which one?" })).toBeNull();
    });

    it("closes the question with Escape or a tap elsewhere", async () => {
      showTwoTogether();
      renderApp();
      const scene = await findPausedScene();
      const ask = async () => {
        await tapAt(scene, markerOf("2026 XO9"));
        await screen.findByRole("dialog", { name: "Which one?" });
      };

      await ask();
      await userEvent.keyboard("{Escape}");
      await expectNoPanel();

      await ask();
      await tapAt(scene, { x: 3, y: 3 });
      await expectNoPanel();
    });

    it("marks an asteroid opened from the list, a link or the arrows", async () => {
      await page.viewport(...DESKTOP);
      const { unmount } = renderApp();
      await findPausedScene();
      const panel = await openAsteroid("2026 XO9");
      await waitFor(() => expect(selected()).toEqual(["2026 XO9"]));
      await userEvent.click(button(panel, "Next asteroid"));
      await waitFor(() => expect(selected()).not.toEqual(["2026 XO9"]));
      expect(selected()).toHaveLength(1);
      unmount();

      renderApp("/?asteroid=2001-yo2");
      await findPausedScene();
      await waitFor(() => expect(selected()).toEqual(["2001 YO2"]));
      expect(
        lastFrame().paths.some((path) => path.designation === "2001 YO2")
      ).toBe(true);
    });

    it("replaces the list with an asteroid tapped beside it", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = renderApp();
      const scene = await findPausedScene();
      await openPasses();
      await still();
      await tapAt(scene, placeOf("2026 YP"));
      await findDetails("2026 YP");

      await goBack();
      await expectNoPanel();
    });

    it.each([
      { before: "a link's asteroid", path: "/?asteroid=2026-YP", open: null },
      {
        before: "About over a link's asteroid",
        path: "/?asteroid=2026-YP",
        open: async () => {
          await userEvent.click(screen.getByRole("button", { name: "About" }));
          await findPanel("About");
        },
      },
      {
        before: "an asteroid from the list",
        path: "/",
        open: () => openAsteroid("2026 YP"),
      },
    ])("closes with Back when it took the place of $before", async (panel) => {
      await page.viewport(...DESKTOP);
      const { goBack, address } = renderApp(panel.path);
      const scene = await findPausedScene();
      if (panel.path !== "/") await findDetails("2026 YP");
      await panel.open?.();
      await still();
      await tapAt(scene, placeOf("2026 XO9"));
      await findDetails("2026 XO9");
      // The details open before the earlier steps have gone from the history
      await waitFor(() => expect(address()).toBe("/?asteroid=2026-XO9"));

      await goBack();
      await expectNoPanel();
      expect(address()).toBe("/");
    });

    it("keeps the way back when the open asteroid is tapped again", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = renderApp();
      const scene = await findPausedScene();
      await openAsteroid("2026 XO9");
      await still();
      await tapAt(scene, placeOf("2026 XO9"));

      await goBack();
      await findPanel("All passes");
    });

    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "a phone", viewport: MOBILE },
    ])(
      "turns to the asteroid, clear of the panel on $layout",
      async ({ viewport }) => {
        await page.viewport(...viewport);
        renderApp();
        const scene = await findPausedScene();
        const before = lastFrame();

        const panel = await openAsteroid("2026 VX3");
        await still();

        const { x, y, depth } = markerOf("2026 VX3");
        const { left, top } = box(scene);
        const covered = box(panel);
        expect(depth).toBeGreaterThan(0);
        if (viewport === DESKTOP) {
          expect(left + x).toBeLessThan(covered.left - 20);
          // Earth is in the middle of the space that's left
          const { x: earthX } = lastFrame().earth;
          const controls = box(screen.getByRole("group", { name: "View" }));
          expect(left + earthX).toBeCloseTo(
            (controls.right + covered.left) / 2,
            0
          );
        } else {
          expect(top + y).toBeLessThan(covered.top - 20);
          const { y: earthY } = lastFrame().earth;
          expect(top + earthY).toBeCloseTo((top + covered.top) / 2, 0);
        }
        // It never zooms by itself
        expect(lastFrame().zoom).toBe(before.zoom);
        expect(lastFrame().earth.radius).toBe(before.earth.radius);

        await userEvent.click(button(panel, "Close"));
        await expectNoPanel();
        await waitFor(() =>
          expect(lastFrame().earth).toMatchObject({
            x: before.earth.x,
            y: before.earth.y,
          })
        );
      }
    );

    it("turns gradually, or at once with reduced motion", async () => {
      await page.viewport(...DESKTOP);
      const depths = async () => {
        const { unmount } = renderApp();
        await findPausedScene();
        await openPasses();
        await still();
        vi.mocked(drawFrame).mockClear();
        await userEvent.click(
          within(await findPanel("All passes")).getByRole("button", {
            name: /^2026 VX3 /,
          })
        );
        await findDetails("2026 VX3");
        await still();
        const seen = vi
          .mocked(drawFrame)
          .mock.calls.map(
            ([, frame]) =>
              frame.markers.find((m) => m.designation === "2026 VX3")!.depth
          );
        unmount();
        return new Set(seen).size;
      };

      expect(await depths()).toBeGreaterThan(3);
      await setReducedMotion(true);
      expect(await depths()).toBe(1);
    });

    it("stops turning when someone drags", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      await page.viewport(...DESKTOP);
      renderApp();
      const scene = await findPausedScene();
      await tapAt(scene, placeOf("2026 VX3"));
      // Dragged before the turn starts, it would only turn afterwards
      await waitFor(() => expect(selected()).toEqual(["2026 VX3"]));
      const at = { pointerId: 9, button: 0, clientY: 300 };
      fireEvent.pointerDown(scene, { ...at, clientX: 500 });
      fireEvent.pointerMove(scene, { ...at, clientX: 520 });
      await new Promise(requestAnimationFrame);
      const { depth } = markerOf("2026 VX3");

      await still();
      expect(markerOf("2026 VX3").depth).toBeCloseTo(depth, 1);
    });
  });

  it("always says that distances are compressed, and explains it", async () => {
    await page.viewport(...MOBILE);
    renderApp();
    await findPausedScene();

    await userEvent.click(screen.getByRole("button", { name: NOTE }));

    expect(
      await screen.findByRole("dialog", { name: "About the distances" })
    ).toHaveTextContent(
      "Space near Earth is stretched so close passes are easier to see. Direction and distance from Earth are correct when read against the rings, but the shapes of paths are not. Select an asteroid to see its path at true scale."
    );
    expect(screen.getByText(NOTE)).toBeVisible();
  });

  it("counts the asteroids without a path, and names the closest", async () => {
    worker.use(closeApproaches(weekWithoutPaths("5693")));
    const { unmount } = renderApp();
    await findPausedScene();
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
