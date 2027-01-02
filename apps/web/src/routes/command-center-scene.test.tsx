import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { drawFrame } from "@/features/command-center/scene/draw-frame";
import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setReducedMotion,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { act, fire } from "@/test/events";
import {
  savedPass,
  savedWeek,
  weekWithoutPaths,
} from "@/test/fixtures/saved-week";
import { box, find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import { closeApproaches } from "@/test/mocks/close-approaches";
import {
  button,
  expectNoPanel,
  findDetails,
  findPanel,
  openAsteroid,
  openPasses,
} from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const NOTE = "Distances compressed. Paths look more curved than they are.";

const sceneImage = () =>
  page.getByRole("img", { name: /asteroids? passing Earth/ });

/** What the scene was last given to draw */
const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];

/** Waits for the scene to load and draw, and stops its rotation */
const findPausedScene = async () => {
  const scene = await find(sceneImage());
  await expect.poll(() => drawFrame).toHaveBeenCalled();
  const pause = page.getByRole("button", { name: "Pause rotation" });
  if (pause.query()) await userEvent.click(pause);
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
    await renderApp();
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
    const { width, height } = scene.element().getBoundingClientRect();
    expect(size.width).toBeCloseTo(width, 0);
    expect(size.height).toBeCloseTo(height, 0);
    expect(document.documentElement.scrollHeight).toBe(viewport[1]);
    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    expect(findLowContrastText()).toEqual([]);
  });

  it("isn't blank", async () => {
    await renderApp();
    const scene = (await findPausedScene()).element() as HTMLCanvasElement;

    const { data } = scene
      .getContext("2d")!
      .getImageData(0, 0, scene.width, scene.height);
    const colors = new Set(new Uint32Array(data.buffer));
    expect(colors.size).toBeGreaterThan(100);
  });

  it("is one image with a summary, and has no tab stop", async () => {
    await renderApp();
    const scene = await findPausedScene();

    await expect
      .element(scene)
      .toHaveAccessibleName(
        "34 asteroids passing Earth, Dec 26 to Jan 1. Closest: 2026 YP, 1.4 LD on Dec 27. Open All passes for the full list."
      );
    expect(scene.element().tabIndex).toBe(-1);
  });

  it("moves with the time while the page is open", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    await renderApp();
    await findPausedScene();
    const before = lastFrame().moon;

    await act(() => {
      vi.advanceTimersByTime(60 * 60_000);
    });

    await expect.poll(() => lastFrame().moon.x).not.toBe(before.x);
  });

  it("draws again when its size changes", async () => {
    await page.viewport(...MOBILE);
    await renderApp();
    await findPausedScene();

    await page.viewport(500, 700);

    await expect.poll(() => lastFrame().size.width).toBe(500);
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
      await renderApp();
      const scene = await findPausedScene();
      const before = xOf("5693");

      await fire(scene, "pointerdown", pointer(1, 200, 200));
      await fire(scene, "pointermove", pointer(1, 260, 200));
      await expect.poll(() => xOf("5693")).not.toBe(before);
      const turned = xOf("5693");

      await fire(scene, "pointerup", pointer(1, 260, 200));
      const draws = vi.mocked(drawFrame).mock.calls.length;
      await fire(scene, "pointermove", pointer(1, 320, 200));
      await new Promise(requestAnimationFrame);
      expect(vi.mocked(drawFrame).mock.calls).toHaveLength(draws);
      expect(xOf("5693")).toBe(turned);
    });

    it("zooms by pinching, without turning", async () => {
      await renderApp();
      const scene = await findPausedScene();
      const ringBefore = lastFrame().rings[0].points[0];
      const { x: centerX } = lastFrame().earth;

      await fire(scene, "pointerdown", pointer(1, 150, 200));
      await fire(scene, "pointerdown", pointer(2, 250, 200));
      await fire(scene, "pointermove", pointer(2, 350, 200));

      await expect.poll(() => lastFrame().zoom).toBeCloseTo(2);
      expect(lastFrame().rings[0].points[0].x - centerX).toBeCloseTo(
        (ringBefore.x - centerX) * 2
      );
    });

    it("doesn't jump after a third finger", async () => {
      await renderApp();
      const scene = await findPausedScene();

      await fire(scene, "pointerdown", pointer(1, 150, 200));
      await fire(scene, "pointerdown", pointer(2, 250, 200));
      await fire(scene, "pointerdown", pointer(3, 200, 300));
      await fire(scene, "pointermove", pointer(2, 350, 200));
      await fire(scene, "pointerup", pointer(3, 200, 300));
      // From 200 to 220 apart
      await fire(scene, "pointermove", pointer(2, 370, 200));

      await expect.poll(() => lastFrame().zoom).toBeCloseTo(1.1);
    });

    it("zooms by scrolling, and keeps the scroll from the page", async () => {
      await renderApp();
      const scene = await findPausedScene();

      const wasNotPrevented = await fire(scene, "wheel", { deltaY: -200 });
      expect(wasNotPrevented).toBe(false);
      await expect.poll(() => lastFrame().zoom).toBeGreaterThan(1);

      await fire(scene, "wheel", { deltaY: 1000 });
      await expect.poll(() => lastFrame().zoom).toBeLessThan(1);
    });

    it("keeps touches from scrolling the page", async () => {
      await renderApp();
      await expect
        .element(await findPausedScene())
        .toHaveStyle({ touchAction: "none" });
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
      await vi.waitFor(
        () => {
          const before = calls;
          calls = vi.mocked(drawFrame).mock.calls.length;
          expect(calls).toBe(before);
        },
        { interval: 100, timeout: 3000 }
      );
    };

    /** A real click or tap, at a place in the scene */
    const tapAt = (scene: Locator, { x, y }: { x: number; y: number }) =>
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
        const { goBack, address } = await renderApp();
        const scene = await findPausedScene();

        await tapAt(scene, placeOf("2026 XO9"));

        await findDetails("2026 XO9");
        expect(address()).toBe("/?asteroid=2026-XO9");
        await expect.poll(() => selected()).toEqual(["2026 XO9"]);
        expect(markerOf("2026 XO9").label?.text).toBe("2026 XO9");

        await goBack();
        await expectNoPanel();
        await expect.poll(() => selected()).toEqual([]);
        expect(address()).toBe("/");
      }
    );

    it("does nothing for a tap on empty space, or a drag", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      await renderApp();
      const scene = await findPausedScene();
      const { left, top } = scene.element().getBoundingClientRect();
      const { x, y } = placeOf("5693");
      const at = { pointerId: 1, button: 0, clientX: left + x, clientY: top + y };

      await tapAt(scene, { x: 3, y: 3 });
      await fire(scene, "pointerdown", { ...at, clientX: at.clientX - 40 });
      await fire(scene, "pointermove", at);
      await fire(scene, "pointerup", at);
      await fire(scene, "click", at);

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
      const { address } = await renderApp();
      const scene = await findPausedScene();
      await tapAt(scene, markerOf("2026 XO9"));

      const question = await find(
        page.getByRole("dialog", {
          name: "Which one?",
        })
      );
      const options = question.getByRole("button").elements();
      expect(options.map((option) => option.textContent)).toEqual([
        "2026 XO9 7.5 LD 0.0193 AU",
        "2026 YD 13.6 LD 0.0349 AU",
      ]);
      await expect.element(options[0]).toHaveFocus();
      expect(findLowContrastText()).toEqual([]);
      expect(address()).toBe("/");

      await userEvent.click(options[1]);
      await findDetails("2026 YD");
      expect(selected()).toEqual(["2026 YD"]);
      await expect
        .element(page.getByRole("dialog", { name: "Which one?" }))
        .not.toBeInTheDocument();
    });

    it("closes the question with Escape or a tap elsewhere", async () => {
      showTwoTogether();
      await renderApp();
      const scene = await findPausedScene();
      const ask = async () => {
        await tapAt(scene, markerOf("2026 XO9"));
        await find(page.getByRole("dialog", { name: "Which one?" }));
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
      const { unmount } = await renderApp();
      await findPausedScene();
      const panel = await openAsteroid("2026 XO9");
      await expect.poll(() => selected()).toEqual(["2026 XO9"]);
      await userEvent.click(button(panel, "Next asteroid"));
      await expect.poll(() => selected()).not.toEqual(["2026 XO9"]);
      expect(selected()).toHaveLength(1);
      await unmount();

      await renderApp("/?asteroid=2001-yo2");
      await findPausedScene();
      await expect.poll(() => selected()).toEqual(["2001 YO2"]);
      expect(
        lastFrame().paths.some((path) => path.designation === "2001 YO2")
      ).toBe(true);
    });

    it("replaces the list with an asteroid tapped beside it", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = await renderApp();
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
          await userEvent.click(page.getByRole("button", { name: "About" }));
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
      const { goBack, address } = await renderApp(panel.path);
      const scene = await findPausedScene();
      if (panel.path !== "/") await findDetails("2026 YP");
      await panel.open?.();
      await still();
      await tapAt(scene, placeOf("2026 XO9"));
      await findDetails("2026 XO9");
      // The details open before the earlier steps have gone from the history
      await expect.poll(() => address()).toBe("/?asteroid=2026-XO9");

      await goBack();
      await expectNoPanel();
      expect(address()).toBe("/");
    });

    it("keeps the way back when the open asteroid is tapped again", async () => {
      await page.viewport(...DESKTOP);
      const { goBack } = await renderApp();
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
        await renderApp();
        // The sheet hides it from screen readers, so its locator stops finding it
        const scene = (await findPausedScene()).element();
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
          const controls = box(page.getByRole("group", { name: "View" }));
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
        await expect
          .poll(() => lastFrame().earth)
          .toMatchObject({
            x: before.earth.x,
            y: before.earth.y,
          });
      }
    );

    it("turns gradually, or at once with reduced motion", async () => {
      await page.viewport(...DESKTOP);
      const depths = async () => {
        const { unmount } = await renderApp();
        await findPausedScene();
        await openPasses();
        await still();
        vi.mocked(drawFrame).mockClear();
        await userEvent.click(
          (await findPanel("All passes")).getByRole("button", {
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
        await unmount();
        return new Set(seen).size;
      };

      expect(await depths()).toBeGreaterThan(3);
      await setReducedMotion(true);
      expect(await depths()).toBe(1);
    });

    it("stops turning when someone drags", async () => {
      vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
      await page.viewport(...DESKTOP);
      await renderApp();
      const scene = await findPausedScene();
      await tapAt(scene, placeOf("2026 VX3"));
      // Dragged before the turn starts, it would only turn afterwards
      await expect.poll(() => selected()).toEqual(["2026 VX3"]);
      const at = { pointerId: 9, button: 0, clientY: 300 };
      await fire(scene, "pointerdown", { ...at, clientX: 500 });
      await fire(scene, "pointermove", { ...at, clientX: 520 });
      await new Promise(requestAnimationFrame);
      const { depth } = markerOf("2026 VX3");

      await still();
      expect(markerOf("2026 VX3").depth).toBeCloseTo(depth, 1);
    });
  });

  it("always says that distances are compressed, and explains it", async () => {
    await page.viewport(...MOBILE);
    await renderApp();
    await findPausedScene();

    await userEvent.click(page.getByRole("button", { name: NOTE }));

    await expect
      .element(page.getByRole("dialog", { name: "About the distances" }))
      .toHaveTextContent(
        "Space near Earth is stretched so close passes are easier to see. Direction and distance from Earth are correct when read against the rings, but the shapes of paths are not. Select an asteroid to see its path at true scale."
      );
    await expect.element(page.getByText(NOTE)).toBeVisible();
  });

  it("counts the asteroids without a path, and names the closest", async () => {
    worker.use(closeApproaches(weekWithoutPaths("5693")));
    const { unmount } = await renderApp();
    await findPausedScene();
    await expect.element(page.getByText("1 asteroid not drawn")).toBeVisible();
    expect(lastFrame().markers).toHaveLength(33);
    await unmount();

    worker.use(closeApproaches(weekWithoutPaths("2026 YP")));
    await renderApp();
    await expect
      .element(page.getByText("Closest this week, 2026 YP, can't be drawn."))
      .toBeVisible();
  });

  it("offers a reload when it crashes, and the rest of the page works", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(drawFrame).mockImplementationOnce(() => {
      throw new Error("Can't draw");
    });
    await page.viewport(...DESKTOP);
    await renderApp();

    const message = page
      .getByRole("alert")
      .filter({ hasText: "The 3D view couldn't load" });
    await expect
      .element(message.getByRole("button", { name: "Reload" }))
      .toBeVisible();
    await expect.element(sceneImage()).not.toBeInTheDocument();
    await expect
      .element(page.getByRole("region", { name: "Close approach alert" }))
      .toBeVisible();

    await userEvent.click(
      page.getByRole("button", { name: "All passes · 34" })
    );
    await expect
      .element(page.getByRole("dialog", { name: "All passes" }))
      .toBeVisible();
  });
});
