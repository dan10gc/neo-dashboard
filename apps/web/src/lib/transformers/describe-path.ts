import type { CloseApproaches, Pass, PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";

import { KM_PER_AU, KM_PER_LD, LUNAR_DISTANCE_AU, formatLd } from "@/lib/units";

const MINUTE_MS = 60_000;
export const MINUTES_PER_DAY = 24 * 60;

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

/** Where an object is on the curve of its distance through the week */
export interface CurvePoint {
  /** Since the start of the tracking window */
  minute: number;
  lunarDistances: number;
  isClosest: boolean;
}

/** What an object's path says about its week */
export interface PathDescription {
  /** Every hour, and the closest point */
  curve: CurvePoint[];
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
    curve: traceDistance(week, pass, points),
    days: listDayDistances(week, pass, points),
    direction: describeDirection(week, pass, points),
    shape: describeShape(points),
    uncertainty: isUncertain ? describePathUncertainty(maxUncertaintyKm) : null,
  };
};

/** How far an object is from Earth at one moment */
export interface DistanceAt {
  distanceAu: number;
  lunarDistances: number;
}

/**
 * The distance at a Unix timestamp in ms, or `null` when the path isn't available.
 * At the closest time it's exactly the miss distance.
 */
export const describeDistanceAt = (
  week: Week,
  pass: Pass,
  time: number
): DistanceAt | null => {
  if (!pass.path) return null;
  const minute = toMinute(week, time);
  const distanceAu = distanceAuAt(week, pass, pass.path.points, minute);
  return { distanceAu, lunarDistances: distanceAu / LUNAR_DISTANCE_AU };
};

/** The number of UTC days in the tracking window */
export const countDays = ({ start, end }: Pick<Week, "start" | "end">) =>
  (Date.parse(end) - Date.parse(start)) / (MINUTES_PER_DAY * MINUTE_MS) + 1;

const toMinute = (week: Week, time: number) =>
  (time - Date.parse(week.start)) / MINUTE_MS;

const closestMinute = (week: Week, pass: Pass) =>
  toMinute(week, Date.parse(pass.closestAt));

/** The miss distance comes from another JPL source, and differs slightly from the path */
const distanceAuAt = (
  week: Week,
  pass: Pass,
  points: PathPoint[],
  minute: number
) =>
  minute === closestMinute(week, pass)
    ? pass.missDistanceAu.best
    : Math.hypot(...positionAt(points, minute)) / KM_PER_AU;

const traceDistance = (
  week: Week,
  pass: Pass,
  points: PathPoint[]
): CurvePoint[] => {
  const closest = closestMinute(week, pass);
  const hours = Array.from({ length: countDays(week) * 24 + 1 }, (_, i) => i * 60);
  // A very close pass is too short for whole hours to show how close it gets
  const minutes = [...new Set([...hours, closest])].sort((a, b) => a - b);

  return minutes.map((minute) => ({
    minute,
    lunarDistances:
      distanceAuAt(week, pass, points, minute) / LUNAR_DISTANCE_AU,
    isClosest: minute === closest,
  }));
};

const listDayDistances = (
  week: Week,
  pass: Pass,
  points: PathPoint[]
): DayDistance[] => {
  const startMs = Date.parse(week.start);

  return Array.from({ length: countDays(week) }, (_, day) => {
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
  const minute = closestMinute(week, pass);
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

/**
 * From Earth to the Sun, between the two known directions around the time. They
 * are a day apart, so it's a unit vector to within 0.01%.
 */
export const sunDirectionAt = (sun: Week["sun"], minute: number): Vector => {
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

/** What an uncertain path means, in words */
export const describePathUncertainty = (maxUncertaintyKm: number | null) => {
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
