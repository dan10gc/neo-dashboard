import type { CloseApproaches, Pass, PathPoint } from "@neo-monitor/api-contract";

import { describePeriod, formatUtcDate } from "@/lib/dates";
import { formatAu, formatLd } from "@/lib/units";

import {
  findClosestPass,
  toLunarDistances,
} from "./calculate-close-approach-alert";
import {
  MINUTES_PER_DAY,
  countDays,
  describePathUncertainty,
} from "./describe-path";

/** Passes beyond this miss distance are far out, in LD */
const FAR_OUT_LD = 40;

/** An asteroid to draw. The scene decides how each fact about it looks */
export interface SceneAsteroid {
  designation: string;
  /** The full name, such as "5693 (1993 EA)" */
  name: string;
  /** Such as "1.4 LD" and "0.0036 AU" */
  missDistance: { ld: string; au: string };
  kind: "pha" | "other";
  /** The closest of the week, whatever the time shown */
  isClosest: boolean;
  /** JPL can't place its path precisely */
  isUncertain: boolean;
  /** What that means, in words. `null` when JPL knows the path well */
  uncertainty: string | null;
  /** Its pass matters less. Never a PHA or the closest */
  isFarOut: boolean;
  /** The text always beside it. `null` for one that only has its name when selected */
  label: string | null;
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
  asteroids: listAsteroids(week.passes, earlierDates),
  moon: week.moon,
  sun: week.sun,
  summary: summarize(week),
  notDrawn: describeNotDrawn(week.passes, earlierDates),
});

const listAsteroids = (
  passes: Pass[],
  earlierDates?: string
): SceneAsteroid[] => {
  const closest = findClosestPass(passes);

  return passes.flatMap((pass) => {
    const { designation, fullName: name, isPha, path } = pass;
    if (!path) return [];

    const isClosest = pass === closest;
    const lunarDistances = toLunarDistances(pass);
    const closestLabel = `${earlierDates ? "Closest" : "Closest this week"} · ${name}`;
    return [
      {
        designation,
        name,
        missDistance: {
          ld: formatLd(lunarDistances),
          au: formatAu(pass.missDistanceAu.best),
        },
        kind: isPha ? "pha" : "other",
        isClosest,
        isUncertain: path.isUncertain,
        uncertainty: path.isUncertain
          ? `Uncertain path. ${describePathUncertainty(path.maxUncertaintyKm)}`
          : null,
        isFarOut: lunarDistances > FAR_OUT_LD && !isPha && !isClosest,
        label: isClosest ? closestLabel : isPha ? name : null,
        points: path.points,
      },
    ];
  });
};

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
