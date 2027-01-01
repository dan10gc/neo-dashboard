import { REDUCED_MOTION_QUERY } from "@/hooks/useMediaQuery";

import {
  HOUR_MS,
  type TrackingWindow,
  clampToWindow,
} from "./tracking-window";

/** Play shows 6 hours each second */
const HOURS_PER_SECOND = 6;
/** After a pause between frames, such as in a hidden tab, it doesn't jump */
const MAX_STEP_MS = 100;

/** What the page says about the time shown. During Play it changes every hour */
export interface TimelineView {
  /** A Unix timestamp in ms */
  time: number;
  /** Whether it follows the real clock, and not only matches it */
  isNow: boolean;
  isPlaying: boolean;
  /** What to read out. `null` when nothing should be */
  announced: { time: number; isNow: boolean } | null;
}

/** All that the scene needs to know */
export interface ShownTime {
  /** The exact time, as a Unix timestamp in ms. Play changes it every frame */
  getTime: () => number;
  /** Calls back after every change */
  subscribe: (listener: () => void) => () => void;
}

const isSameView = (a: TimelineView, b: TimelineView) =>
  a.time === b.time &&
  a.isNow === b.isNow &&
  a.isPlaying === b.isPlaying &&
  a.announced === b.announced;

const floorToHour = (time: number) => Math.floor(time / HOUR_MS) * HOUR_MS;

/**
 * Everything that changes the time shown: the slider, Play, "Back to now" and new
 * data. What stops Play is decided here. The exact time isn't React state, so Play
 * doesn't render the page on every frame.
 */
export const createTimeline = () => {
  let trackingWindow: TrackingWindow = { start: 0, end: 0 };
  let now = 0;
  /** Where someone moved to. `null` is Now */
  let moved: number | null = null;
  let announced: TimelineView["announced"] = null;
  /** Play's next frame, where it started, and the time since its last step */
  let playing: { frame: number; from: number; waited: number } | null = null;

  const getTime = () => moved ?? clampToWindow(now, trackingWindow);
  /** Whole hours during Play, but never before the time it started from */
  const getClockTime = () =>
    playing ? Math.max(playing.from, floorToHour(getTime())) : getTime();

  const readView = (): TimelineView => ({
    time: getClockTime(),
    isNow: moved === null,
    isPlaying: playing !== null,
    announced,
  });
  let view = readView();

  const listeners = new Set<() => void>();
  const changed = () => {
    const next = readView();
    if (!isSameView(view, next)) view = next;
    listeners.forEach((listener) => listener());
  };

  const stop = () => {
    if (!playing) return;
    cancelAnimationFrame(playing.frame);
    moved = getClockTime();
    playing = null;
  };
  const announce = () => {
    announced = { time: getTime(), isNow: moved === null };
  };

  const step = (elapsedMs: number) => {
    if (!playing) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      playing.waited += elapsedMs;
      if (playing.waited < 1000) return;
      playing.waited -= 1000;
      const stepMs = HOURS_PER_SECOND * HOUR_MS;
      // To 00:00, 06:00, 12:00 or 18:00
      moved = (Math.floor(getTime() / stepMs) + 1) * stepMs;
    } else {
      moved = getTime() + (elapsedMs / 1000) * HOURS_PER_SECOND * HOUR_MS;
    }
    if (moved < trackingWindow.end) return;
    moved = trackingWindow.end;
    stop();
    announce();
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getTime,
    /** The same object until something in it changes */
    getView: () => view,

    /**
     * Takes the week's window and the real time. A time that isn't in the window
     * goes back to Now.
     */
    update: (nextWindow: TrackingWindow, nextNow: number) => {
      // The end of the last week has another name in this one, and would be read again
      if (nextWindow.end !== trackingWindow.end) announced = null;
      trackingWindow = nextWindow;
      now = nextNow;
      if (moved !== null && moved !== clampToWindow(moved, trackingWindow)) {
        stop();
        moved = null;
        announced = null;
      }
      changed();
    },

    /** From the time shown, or from the start when it's at the end */
    play: () => {
      if (playing) return;
      moved = getTime() >= trackingWindow.end ? trackingWindow.start : getTime();
      announced = null;

      let last = performance.now();
      const onFrame = () => {
        if (!playing) return;
        const time = performance.now();
        playing.frame = requestAnimationFrame(onFrame);
        step(Math.min(time - last, MAX_STEP_MS));
        last = time;
        changed();
      };
      playing = {
        frame: requestAnimationFrame(onFrame),
        from: moved,
        waited: 0,
      };
      changed();
    },
    /** Stops at the hour that the clock shows */
    pause: ({ isAnnounced = false } = {}) => {
      if (!playing) return;
      stop();
      if (isAnnounced) announce();
      changed();
    },
    /** Stops Play too. The slider reads out its own time, so it isn't announced */
    moveTo: (time: number, { isAnnounced = false } = {}) => {
      stop();
      moved = clampToWindow(time, trackingWindow);
      announced = null;
      if (isAnnounced) announce();
      changed();
    },
    backToNow: () => {
      stop();
      moved = null;
      announce();
      changed();
    },
  };
};

export type Timeline = ReturnType<typeof createTimeline>;

/** All that a component needs to show the clock's time. The scene has `ShownTime` */
export type ShownClock = Pick<Timeline, "subscribe" | "getView">;
