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
import { savedWeek } from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
  pendingCloseApproaches,
} from "@/test/mocks/close-approaches";
import { box, expectNoPanel, findPanel, openAsteroid } from "@/test/panels";

vi.mock("@/features/command-center/scene/draw-frame", { spy: true });

const findSlider = () => screen.findByRole("slider", { name: "Time shown" });
const clock = () => screen.getByTestId("timeline-clock").textContent;
const lastFrame = () => vi.mocked(drawFrame).mock.lastCall![1];

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => userEvent.click(button(name));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Moves the slider as a drag does, in hours since the start of the week */
const dragTo = async (hours: number) =>
  fireEvent.change(await findSlider(), { target: { value: String(hours) } });
/** The clock's time in hours since the start of Dec 26 */
const clockHours = () => {
  const [, month, day, hour] = /(Dec|Jan) (\d+), (\d+):/.exec(clock())!;
  return (Number(day) - 26 + (month === "Jan" ? 31 : 0)) * 24 + Number(hour);
};

/** What the timeline's live region says from now on */
const recordAnnouncements = () => {
  const region = within(
    screen.getByRole("group", { name: "Timeline" })
  ).getByRole("status");
  const announced: string[] = [];
  new MutationObserver(() => {
    if (region.textContent) announced.push(region.textContent);
  }).observe(region, { characterData: true, childList: true, subtree: true });
  return announced;
};

/** Waits for the scene and stops its rotation, so only the time moves it */
const findPausedScene = async () => {
  await screen.findByRole("img", { name: /asteroids? passing Earth/ });
  await waitFor(() => expect(drawFrame).toHaveBeenCalled());
  const pause = screen.queryByRole("button", { name: "Pause rotation" });
  if (pause) await userEvent.click(pause);
};

describe("Command center timeline", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    await page.viewport(...DESKTOP);
    vi.mocked(drawFrame).mockClear();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("starts at Now, and moves the scene by keyboard", async () => {
    renderApp();
    const slider = await findSlider();
    await findPausedScene();
    expect(clock()).toBe("Now · Dec 26, 17:40 UTC");
    expect(slider).toHaveAttribute("aria-valuetext", "Now, Dec 26, 17:40 UTC");
    const { moon } = lastFrame();

    slider.focus();
    for (const [key, time] of [
      ["{ArrowRight}", "Dec 26, 18:00 UTC"],
      ["{ArrowUp}", "Dec 26, 19:00 UTC"],
      ["{ArrowLeft}", "Dec 26, 18:00 UTC"],
      ["{PageUp}", "Dec 27, 18:00 UTC"],
      ["{PageDown}", "Dec 26, 18:00 UTC"],
      ["{End}", "Jan 1, 24:00 UTC"],
      ["{ArrowRight}", "Jan 1, 24:00 UTC"],
      ["{ArrowDown}", "Jan 1, 23:00 UTC"],
      ["{Home}", "Dec 26, 00:00 UTC"],
      ["{ArrowLeft}", "Dec 26, 00:00 UTC"],
      ["{PageUp}{PageUp}", "Dec 28, 00:00 UTC"],
    ]) {
      await userEvent.keyboard(key);
      expect(clock()).toBe(time);
      expect(slider).toHaveAttribute("aria-valuetext", time);
    }
    await waitFor(() => expect(lastFrame().moon.x).not.toBeCloseTo(moon.x, 0));
  });

  it("lands on whole hours when dragged, and never says Now by itself", async () => {
    renderApp();
    await dragTo(34.4);
    expect(clock()).toBe("Dec 27, 10:00 UTC");
    await dragTo(34.6);
    expect(clock()).toBe("Dec 27, 11:00 UTC");

    // The hour that it is now
    await dragTo(17.7);
    expect(clock()).toBe("Dec 26, 18:00 UTC");
  });

  it("goes back to Now, which follows the real clock", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    renderApp();
    const slider = await findSlider();
    const back = button("Back to now");
    expect(back).toHaveAttribute("aria-disabled", "true");

    await dragTo(100);
    expect(back).toHaveAttribute("aria-disabled", "false");
    act(() => void vi.advanceTimersByTime(60_000));
    expect(clock()).toBe("Dec 30, 04:00 UTC");

    await userEvent.click(back);
    expect(clock()).toBe("Now · Dec 26, 17:41 UTC");
    expect(back).toHaveFocus();
    expect(back).toHaveAttribute("aria-disabled", "true");
    act(() => void vi.advanceTimersByTime(60_000));
    expect(clock()).toBe("Now · Dec 26, 17:42 UTC");
    expect((slider as HTMLInputElement).valueAsNumber).toBeCloseTo(17.7);
  });

  it("plays 6 hours per second, and pauses on the hour that the clock shows", async () => {
    renderApp();
    await findPausedScene();
    await dragTo(24);
    vi.mocked(drawFrame).mockClear();
    const times: string[] = [];
    const observer = new MutationObserver(() => times.push(clock()));
    observer.observe(screen.getByTestId("timeline-clock"), {
      characterData: true,
      subtree: true,
    });

    const start = performance.now();
    await press("Play");
    await waitFor(() => expect(clockHours()).toBeGreaterThanOrEqual(36));
    const seconds = (performance.now() - start) / 1000;
    // Slow machines skip time, and never go faster
    expect(seconds).toBeGreaterThan(1.9);
    expect(seconds).toBeLessThan(6);
    // Smoothly, and not in the clock's steps of an hour
    const places = vi.mocked(drawFrame).mock.calls.map(([, f]) => f.moon.x);
    expect(new Set(places).size).toBeGreaterThan(20);

    observer.disconnect();
    expect(times.length).toBeGreaterThan(5);
    expect(times.filter((time) => !time.endsWith(":00 UTC"))).toEqual([]);

    await press("Pause");
    const paused = clock();
    expect(paused).toMatch(/:00 UTC$/);
    await wait(300);
    expect(clock()).toBe(paused);
    expect(button("Play")).toBeVisible();
  });

  it("never goes back before the time that Play started from", async () => {
    renderApp();
    await findSlider();
    fireEvent.click(button("Play"));
    fireEvent.click(button("Pause"));
    expect(clock()).toBe("Dec 26, 17:40 UTC");
  });

  it("stops at the end, and replays from the start", async () => {
    renderApp();
    await dragTo(165);
    await press("Play");
    const replay = await screen.findByRole("button", { name: "Replay" });
    expect(clock()).toBe("Jan 1, 24:00 UTC");

    await userEvent.click(replay);
    expect(clockHours()).toBeLessThan(24);
    expect(button("Pause")).toBeVisible();
  });

  it.each([
    { name: "dragging", stop: () => dragTo(50) },
    {
      name: "holding the handle",
      stop: async () => fireEvent.pointerDown(await findSlider()),
    },
    { name: "a key", stop: async () => fireEvent.keyDown(await findSlider(), { key: "End" }) },
    { name: "Back to now", stop: () => press("Back to now") },
  ])("stops playing on $name", async ({ stop }) => {
    renderApp();
    await findSlider();
    await press("Play");
    await stop();

    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    const stopped = clock();
    await wait(300);
    expect(clock()).toBe(stopped);
  });

  it("plays on beside the drawer and while the scene turns", async () => {
    renderApp();
    await findPausedScene();
    await press("Play");
    await openAsteroid("2026 XO9");
    await press("Turn left");
    expect(button("Pause")).toBeVisible();
  });

  it.each([/^Alert level/, /^All passes/, /^About$/])(
    "pauses under the sheet of %s on phones, and stays paused",
    async (name) => {
      await page.viewport(...MOBILE);
      renderApp();
      await findSlider();
      const announced = recordAnnouncements();
      await press("Play");
      await userEvent.click(screen.getByRole("button", { name }));
      await screen.findByRole("dialog");
      const paused = clock();
      await wait(300);
      expect(clock()).toBe(paused);

      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      expect(button("Play")).toBeVisible();
      expect(clock()).toBe(paused);
      expect(announced).toEqual([]);
    }
  );

  it("announces a pause, the end and Now once, and nothing during Play", async () => {
    renderApp();
    await findSlider();
    const announced = recordAnnouncements();

    await dragTo(160);
    await press("Play");
    await wait(400);
    expect(announced).toEqual([]);
    await press("Pause");
    expect(announced).toEqual([clock()]);

    await press("Play");
    await screen.findByRole("button", { name: "Replay" });
    await press("Back to now");
    expect(announced.slice(1)).toEqual([
      "Jan 1, 24:00 UTC",
      "Now, Dec 26, 17:40 UTC",
    ]);
  });

  it("moves in 6-hour steps with reduced motion, and says so", async () => {
    const note = "Reduced motion is on, so time moves in 6-hour steps.";
    const { unmount } = renderApp();
    await findSlider();
    expect(screen.queryByText(note)).toBeNull();
    unmount();

    await setReducedMotion(true);
    renderApp();
    await findPausedScene();
    expect(screen.getByText(note)).toBeVisible();

    const seen = new Set<string>();
    const observer = new MutationObserver(() => seen.add(clock()));
    observer.observe(screen.getByTestId("timeline-clock"), {
      characterData: true,
      childList: true,
      subtree: true,
    });
    await press("Play");
    await waitFor(() => expect(clock()).toBe("Dec 27, 06:00 UTC"));
    observer.disconnect();
    expect([...seen]).toEqual([
      "Dec 26, 17:40 UTC",
      "Dec 26, 18:00 UTC",
      "Dec 27, 00:00 UTC",
      "Dec 27, 06:00 UTC",
    ]);
  });

  describe("the open asteroid", () => {
    const CLOSEST = "Go to closest approach";
    const distance = (panel: HTMLElement) =>
      within(panel).getByText(/^Distance at/).parentElement!.textContent;
    /** It can be on either side of Earth, whichever is the shorter turn */
    const besideEarth = (designation: string) => {
      const { earth, markers } = lastFrame();
      const { x, y } = markers.find((m) => m.designation === designation)!;
      return { across: Math.abs(x - earth.x), down: y - earth.y };
    };
    /** Waits until the camera has stopped */
    const findStillScene = async () => {
      let drawn = -1;
      await waitFor(
        async () => {
          const before = drawn;
          drawn = vi.mocked(drawFrame).mock.calls.length;
          await wait(150);
          expect(before).toBe(drawn);
        },
        { timeout: 5000 }
      );
    };

    it("has its distance at the time shown, which changes with the clock", async () => {
      renderApp();
      const panel = await openAsteroid("2026 XO9");
      expect(distance(panel)).toContain("Distance at Dec 26, 17:40 UTC");

      await dragTo(24);
      const before = distance(panel);
      expect(before).toMatch(/^Distance at Dec 27, 00:00 UTC \d+\.\d LD 0\.\d{4} AU/);

      const labels = new Set<string>();
      const observer = new MutationObserver(() => labels.add(distance(panel)));
      observer.observe(panel, {
        characterData: true,
        childList: true,
        subtree: true,
      });
      await press("Play");
      await waitFor(() => expect(clockHours()).toBeGreaterThanOrEqual(30));
      await press("Pause");
      observer.disconnect();

      expect(labels.size).toBeGreaterThan(3);
      expect([...labels].filter((text) => !/, \d\d:00 UTC/.test(text))).toEqual([]);
      expect(distance(panel)).toContain(`Distance at ${clock()}`);
      expect(distance(panel)).not.toBe(before);
      expect(within(panel).getByText(/^Distance at/).closest("[aria-live]")).toBeNull();
    });

    it("goes to its closest approach, which stops Play and is announced once", async () => {
      renderApp();
      await findPausedScene();
      const panel = await openAsteroid("2026 YP");
      const announced = recordAnnouncements();
      await press("Play");
      await press(CLOSEST);

      expect(clock()).toBe("Dec 27, 10:04 UTC");
      expect(button("Play")).toBeVisible();
      expect(distance(panel)).toMatch(
        /^Distance at Dec 27, 10:04 UTC 1\.4 LD 0\.0036 AU/
      );
      await wait(300);
      expect(clock()).toBe("Dec 27, 10:04 UTC");
      expect(announced).toEqual(["Dec 27, 10:04 UTC"]);
      expect(button(CLOSEST)).toHaveFocus();

      // Again after moving away
      await dragTo(100);
      await press(CLOSEST);
      expect(announced).toEqual(["Dec 27, 10:04 UTC", "Dec 27, 10:04 UTC"]);
    });

    it("is turned to again at its closest approach", async () => {
      renderApp();
      await findPausedScene();
      await openAsteroid("2026 YP");
      await press(CLOSEST);
      await findStillScene();
      const { across, down } = besideEarth("2026 YP");

      for (let i = 0; i < 4; i++) await press("Turn left");
      await press("Start rotation");
      await wait(600);
      expect(besideEarth("2026 YP").across).not.toBeCloseTo(across, 0);

      await press(CLOSEST);
      expect(button("Start rotation")).toBeVisible();
      await findStillScene();
      expect(besideEarth("2026 YP").across).toBeCloseTo(across, 0);
      expect(besideEarth("2026 YP").down).toBeCloseTo(down, 0);
    });

    it("goes there from a full-height sheet, which shrinks to half", async () => {
      await page.viewport(...MOBILE);
      renderApp();
      await findPausedScene();
      const panel = await openAsteroid("2026 YP");
      // Before the sheet hides the rest of the page from screen readers
      const region = screen
        .getByTestId("timeline-clock")
        .closest("[role=group]")!
        .querySelector("[role=status]")!;
      await press("Expand");
      const height = () => box(panel).height;
      await waitFor(() => expect(height()).toBeCloseTo(MOBILE[1] - 24, 0));

      await press(CLOSEST);

      await waitFor(() => expect(height()).toBeCloseTo(MOBILE[1] / 2, 0));
      expect(distance(panel)).toContain("Distance at Dec 27, 10:04 UTC 1.4 LD");
      expect(region).toHaveTextContent("Dec 27, 10:04 UTC");
      // The sheet hides what's outside it, except for this
      expect(region.closest("[aria-hidden=true]")).toBeNull();
      expect(
        screen.getByTestId("timeline-clock").closest("[aria-hidden=true]")
      ).not.toBeNull();

      await press("Expand");
      await waitFor(() => expect(height()).toBeCloseTo(MOBILE[1] - 24, 0));
    });

    it.each([MOBILE, [320, 640] as const])(
      "fits its buttons on phones, at %s px wide",
      async (...viewport) => {
        await page.viewport(...viewport);
        renderApp();
        const panel = await openAsteroid("2026 YP");
        for (const name of [CLOSEST, "Share"]) {
          expect(box(button(name)).right).toBeLessThanOrEqual(viewport[0] - 16);
          expect(box(button(name)).height).toBeGreaterThanOrEqual(44);
        }
        expect(panel.scrollWidth).toBe(viewport[0]);
        expect(findLowContrastText()).toEqual([]);
      }
    );
  });

  describe("when a new week arrives", () => {
    const nextWeek = {
      ...savedWeek,
      start: "2026-12-27",
      end: "2027-01-02",
      checkedAt: "2026-12-27T00:10:00.000Z",
    };
    /** Lets the half-hourly refresh get the next day's week */
    const getNextWeek = async () => {
      worker.use(closeApproaches(nextWeek));
      vi.setSystemTime(Date.parse("2026-12-27T00:20:00Z"));
      act(() => void vi.advanceTimersByTime(31 * 60_000));
      await expect
        .poll(() => screen.getByTestId("timeline-marks").parentElement!.textContent)
        .toMatch(/Jan 2/);
    };
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    });

    it("keeps a time that is still in it", async () => {
      renderApp();
      await dragTo(100);
      await getNextWeek();
      expect(clock()).toBe("Dec 30, 04:00 UTC");
      const slider = (await findSlider()) as HTMLInputElement;
      expect(slider.valueAsNumber).toBe(76);
    });

    it("goes back to Now from a time that isn't", async () => {
      renderApp();
      await dragTo(3);
      await getNextWeek();
      expect(clock()).toMatch(/^Now · Dec 27, 00:5\d UTC$/);
    });

    it("doesn't announce the end of the last one again", async () => {
      renderApp();
      await dragTo(166);
      const announced = recordAnnouncements();
      await press("Play");
      await screen.findByRole("button", { name: "Replay" });
      await getNextWeek();
      expect(clock()).toBe("Jan 2, 00:00 UTC");
      expect(announced).toEqual(["Jan 1, 24:00 UTC"]);
    });

    it("stops playing a time that isn't in it", async () => {
      renderApp();
      await dragTo(0);
      await press("Play");
      await getNextWeek();
      expect(button("Play")).toBeVisible();
      expect(clock()).toMatch(/^Now · Dec 27, 00:5\d UTC$/);
    });

    it("plays on", async () => {
      renderApp();
      await dragTo(30);
      await press("Play");
      await getNextWeek();
      expect(button("Pause")).toBeVisible();
      expect(clockHours()).toBeGreaterThanOrEqual(30);
    });
  });

  it("marks every pass, with the selected one on top", async () => {
    renderApp();
    await findSlider();
    const looks = (look: string) =>
      [
        ...screen
          .getByTestId("timeline-marks")
          .querySelectorAll<HTMLElement>(`[data-look=${look}]`),
      ].map(({ dataset }) => dataset.pass);
    expect(looks("other")).toHaveLength(31);
    expect(looks("pha")).toHaveLength(2);
    expect(looks("closest")).toEqual(["2026 YP"]);

    await openAsteroid("2026 XO9");
    expect(looks("selected")).toEqual(["2026 XO9"]);
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "the smallest desktop", viewport: [1100, 700] as const },
    { layout: "a phone", viewport: MOBILE },
    { layout: "the narrowest phones", viewport: [320, 640] as const },
  ])("fits on $layout, and its marks match the handle", async ({ viewport }) => {
    await page.viewport(...viewport);
    await setReducedMotion(true);
    renderApp();
    const slider = (await findSlider()) as HTMLInputElement;
    await findPausedScene();

    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    expect(document.documentElement.scrollHeight).toBe(viewport[1]);
    expect(box(slider).left).toBeGreaterThanOrEqual(0);
    expect(box(slider).right).toBeLessThanOrEqual(viewport[0]);
    expect(box(slider).height).toBeGreaterThanOrEqual(44);
    for (const name of ["Play", "Back to now"]) {
      expect(box(button(name)).height).toBeGreaterThanOrEqual(44);
      expect(button(name).scrollWidth).toBeLessThanOrEqual(button(name).clientWidth);
    }
    expect(findLowContrastText()).toEqual([]);

    // The handle is 16px wide, and stays inside the slider
    const { left, width } = box(slider);
    const handle = left + 8 + (slider.valueAsNumber / 168) * (width - 16);
    const now = box(screen.getByTestId("timeline-now"));
    expect((now.left + now.right) / 2).toBeCloseTo(handle, 0);
  });

  it("pauses when the window gets too narrow for the open drawer", async () => {
    renderApp();
    await findSlider();
    await openAsteroid("2026 XO9");
    fireEvent.click(button("Play"));
    await act(() => page.viewport(...MOBILE));
    await findPanel("Asteroid 2026 XO9");
    const paused = clock();
    await wait(300);
    expect(clock()).toBe(paused);
  });

  it("keeps the Now mark on the track when the device's clock is slow", async () => {
    renderApp("/", Date.parse("2026-12-25T12:00:00Z"));
    await findSlider();
    expect(screen.getByTestId("timeline-now").style.left).toBe("0%");
  });

  it("stays away during a retry, so the message doesn't move", async () => {
    worker.use(failingCloseApproaches());
    renderApp();
    const retry = await screen.findByRole("button", { name: "Try again" });
    worker.use(pendingCloseApproaches(savedWeek).handler);
    await userEvent.click(retry);
    await wait(100);
    expect(screen.queryByRole("group", { name: "Timeline" })).toBeNull();
  });

  it("ends the drawer above it", async () => {
    renderApp("/?asteroid=2026-XO9");
    const panel = await findPanel("Asteroid 2026 XO9");
    const timeline = screen.getByRole("group", { name: "Timeline" });
    expect(box(panel).bottom).toBeLessThanOrEqual(box(timeline).top);
  });

  it.each([DESKTOP, MOBILE])(
    "keeps its space while the week loads, at %s px wide",
    async (...viewport) => {
      await page.viewport(...viewport);
      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      renderApp();
      const { height } = box(
        await screen.findByRole("group", { name: "Timeline" })
      );
      expect(screen.queryByRole("slider")).toBeNull();
      respond();
      await findSlider();
      expect(
        box(screen.getByRole("group", { name: "Timeline" })).height
      ).toBeCloseTo(height, 0);
    }
  );
});
