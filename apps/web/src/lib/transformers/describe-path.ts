import type { CloseApproaches, Pass, PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";

import { KM_PER_AU, KM_PER_LD, LUNAR_DISTANCE_AU, formatLd } from "@/lib/units";

const MINUTE_MS = 60_000;
const MINUTES_PER_DAY = 24 * 60;

/** Up to this far from the Sun's direction, an object is on the side facing it */
const FACING_SUN_DEGREES = 60;
/** Beyond this, it's on the side facing away */
const FACING_AWAY_DEGREES = 120;
/** Up to this far from the plane of Earth's orbit counts as close to it */
const CLOSE_TO_PLANE_DEGREES = 5;
/** A path that turns less than this looks straight */
const STRAIGHT_DEGREES = 5;

type Vector = [number, number, number];

/** The closest an object gets to Earth within one UTC day */
export interface DayDistance {
  /** The UTC day, such as "2026-12-26" */
  date: string;
  missDistanceAu: number;
  lunarDistances: number;
}

/** What an object's path says about its week, in words */
export interface PathDescription {
  /** One for each day of the tracking window */
  days: DayDistance[];
  direction: string;
  shape: string;
  /** `null` when JPL knows the path well */
  uncertainty: string | null;
}

type Week = Pick<CloseApproaches, "start" | "end" | "sun">;

/** Describes the path of one pass, or `null` when it isn't available */
export const describePath = (week: Week, pass: Pass): PathDescription | null => {
  if (!pass.path) return null;
  const { points, maxUncertaintyKm, isUncertain } = pass.path;

  return {
    days: listDayDistances(week, pass, points),
    direction: describeDirection(week, pass, points),
    shape: describeShape(points),
    uncertainty: isUncertain ? describeUncertainty(maxUncertaintyKm) : null,
  };
};

const listDayDistances = (
  { start, end }: Week,
  pass: Pass,
  points: PathPoint[]
): DayDistance[] => {
  const startMs = Date.parse(start);
  const dayCount =
    (Date.parse(end) - startMs) / (MINUTES_PER_DAY * MINUTE_MS) + 1;

  return Array.from({ length: dayCount }, (_, day) => {
    const firstMinute = day * MINUTES_PER_DAY;
    const date = new Date(startMs + firstMinute * MINUTE_MS)
      .toISOString()
      .slice(0, 10);
    // The same number as the miss distance, which comes from another JPL source
    const missDistanceAu =
      date === pass.closestAt.slice(0, 10)
        ? pass.missDistanceAu.best
        : closestKmInDay(points, firstMinute) / KM_PER_AU;

    return {
      date,
      missDistanceAu,
      lunarDistances: missDistanceAu / LUNAR_DISTANCE_AU,
    };
  });
};

const closestKmInDay = (points: PathPoint[], firstMinute: number) => {
  let closest = Infinity;
  for (let minute = 0; minute <= MINUTES_PER_DAY; minute++) {
    const position = positionAt(points, firstMinute + minute);
    closest = Math.min(closest, Math.hypot(...position));
  }
  return closest;
};

const describeDirection = (week: Week, pass: Pass, points: PathPoint[]) => {
  const minute =
    (Date.parse(pass.closestAt) - Date.parse(week.start)) / MINUTE_MS;
  const position = positionAt(points, minute);

  const fromSun = angleBetween(position, sunDirectionAt(week.sun, minute));
  const side =
    fromSun <= FACING_SUN_DEGREES
      ? "on the side of Earth facing the Sun"
      : fromSun > FACING_AWAY_DEGREES
        ? "on the side of Earth facing away from the Sun"
        : "to the side of Earth, as seen from the Sun";

  // z points to the north of the plane of Earth's orbit
  const abovePlane = 90 - angleBetween(position, [0, 0, 1]);
  const plane =
    Math.abs(abovePlane) <= CLOSE_TO_PLANE_DEGREES
      ? "close to"
      : abovePlane > 0
        ? "above"
        : "below";

  return `At its closest, it's ${side}, ${plane} the plane of Earth's orbit.`;
};

/** Between the two known directions around the time. They are a day apart */
const sunDirectionAt = (sun: Week["sun"], minute: number): Vector => {
  const next = sun.findIndex((entry) => entry.minute > minute);
  // Before the first known direction, or after the last (-1)
  if (next < 1) return sun.at(next)!.direction;

  const from = sun[next - 1];
  const to = sun[next];
  const t = (minute - from.minute) / (to.minute - from.minute);
  return from.direction.map(
    (value, axis) => value + t * (to.direction[axis] - value)
  ) as Vector;
};

const describeShape = (points: PathPoint[]) => {
  const velocity = ([, , , , x, y, z]: PathPoint): Vector => [x, y, z];
  const turned = angleBetween(velocity(points[0]), velocity(points.at(-1)!));

  return turned < STRAIGHT_DEGREES
    ? "At true scale, its path is close to straight."
    : `At true scale, its path bends by about ${Math.round(turned)}° over the week.`;
};

const describeUncertainty = (maxUncertaintyKm: number | null) => {
  if (maxUncertaintyKm === null) return "JPL gives no uncertainty for this path.";

  // Rounded up, or it would promise more than JPL does
  const lunarDistances = Math.ceil((maxUncertaintyKm / KM_PER_LD) * 10) / 10;
  return `JPL's best estimate. The asteroid is probably within ${formatLd(lunarDistances)} of this path.`;
};

/** In degrees, from 0 to 180 */
const angleBetween = (a: Vector, b: Vector) => {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cosine = dot / (Math.hypot(...a) * Math.hypot(...b));
  // Rounding can take it just past 1
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
};
