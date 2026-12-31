import type { CloseApproaches, Pass, PathPoint } from "@neo-monitor/api-contract";

import { describePeriod, formatUtcDate } from "@/lib/dates";
import { formatLd } from "@/lib/units";

import {
  findClosestPass,
  toLunarDistances,
} from "./calculate-close-approach-alert";
import { countDays } from "./describe-path";

const MINUTES_PER_DAY = 24 * 60;

/** An asteroid to draw. The scene decides how each kind looks */
export interface SceneAsteroid {
  designation: string;
  kind: "pha" | "other";
  points: readonly PathPoint[];
}

/** What the 3D scene shows */
export interface SceneContent {
  /** The first UTC day, such as "2026-12-26". Every `minute` counts from it */
  start: string;
  /** The length of the tracking window */
  minutes: number;
  /** Only those with a path */
  asteroids: SceneAsteroid[];
  moon: readonly PathPoint[];
  sun: CloseApproaches["sun"];
  /** The scene in words, for screen readers */
  summary: string;
  /** Such as "1 asteroid not drawn". `null` when every asteroid has a path */
  notDrawn: string | null;
}

/**
 * Works out what the scene draws.
 *
 * @param earlierDates - The week's dates, when it isn't this week's
 */
export const describeScene = (
  week: CloseApproaches,
  earlierDates?: string
): SceneContent => ({
  start: week.start,
  minutes: countDays(week) * MINUTES_PER_DAY,
  asteroids: week.passes.flatMap(({ designation, isPha, path }) =>
    path
      ? [{ designation, kind: isPha ? "pha" : "other", points: path.points }]
      : []
  ),
  moon: week.moon,
  sun: week.sun,
  summary: summarize(week),
  notDrawn: describeNotDrawn(week.passes, earlierDates),
});

const summarize = ({ passes, start, end }: CloseApproaches) => {
  const dates = `${formatUtcDate(start)} to ${formatUtcDate(end)}`;
  const closest = findClosestPass(passes);
  if (!closest) return `No asteroids passing Earth, ${dates}.`;

  const distance = formatLd(toLunarDistances(closest));
  return `${countAsteroids(passes.length)} passing Earth, ${dates}. Closest: ${closest.fullName}, ${distance} on ${formatUtcDate(closest.closestAt)}. Open All passes for the full list.`;
};

const describeNotDrawn = (passes: Pass[], earlierDates?: string) => {
  const missing = passes.filter((pass) => !pass.path);
  if (missing.length === 0) return null;

  const closest = findClosestPass(passes)!;
  if (closest.path) return `${countAsteroids(missing.length)} not drawn`;

  const sentence = `Closest ${describePeriod(earlierDates)}, ${closest.fullName}, can't be drawn.`;
  const others = missing.length - 1;
  return others > 0
    ? `${sentence} ${countAsteroids(others, "other ")} not drawn.`
    : sentence;
};

const countAsteroids = (count: number, which = "") =>
  `${count} ${which}asteroid${count === 1 ? "" : "s"}`;
