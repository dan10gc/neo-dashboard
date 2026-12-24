import type { NeoFeedResponse } from "@/types/neo";

import { type CloseApproach, getCloseApproaches } from "./transformers";

/** 1 LD in AU, by the conversion behind the feed's own lunar distances */
export const LUNAR_DISTANCE_AU = 1 / 389;

/**
 * The alert levels, from the closest to the furthest pass. A level applies when
 * the closest PHA passes within `maxAu`. See docs/adr/0001.
 */
export const ALERT_LEVELS = [
  { score: 5, name: "Inside the Moon's orbit", maxAu: LUNAR_DISTANCE_AU },
  { score: 4, name: "Very close", maxAu: 0.01 },
  { score: 3, name: "Close", maxAu: 0.05 },
  { score: 2, name: "Tracked", maxAu: 0.1 },
  { score: 1, name: "Routine", maxAu: Infinity },
] as const;

export type AlertLevel = (typeof ALERT_LEVELS)[number];

/** One object's pass, as the alert card names it */
export type ClosePass = Pick<
  CloseApproach,
  "name" | "diameter" | "lunarDistances" | "time"
>;

export interface CloseApproachAssessment {
  level: AlertLevel;
  totalTracked: number;
  totalPhas: number;
  /** The PHA that set the level. Without one, the level is 1 */
  closestPha: ClosePass | undefined;
  /** The closest of all objects, PHA or not */
  closestObject: ClosePass | undefined;
  /** The highest speed of all objects, PHA or not */
  fastestKmPerSecond: number | undefined;
}

/**
 * Summarises the tracking window for the alert card. The level comes only from
 * the closest PHA's miss distance. It says nothing about impact risk, which
 * isn't in the feed.
 */
export const assessCloseApproaches = (
  data: NeoFeedResponse
): CloseApproachAssessment => {
  const objects = Object.values(data.near_earth_objects).flat();

  const passes = getCloseApproaches(data).sort((a, b) => a.au - b.au);
  // The same pass that the close approaches table highlights
  const closestPha = passes.find((pass) => pass.isClosestPha);
  const closestPhaAu = closestPha?.au ?? Infinity;

  return {
    // Never undefined, as the last level has no limit
    level: ALERT_LEVELS.find(({ maxAu }) => closestPhaAu <= maxAu)!,
    totalTracked: objects.length,
    totalPhas: objects.filter(
      (neo) => neo.is_potentially_hazardous_asteroid
    ).length,
    closestPha,
    closestObject: passes.at(0),
    fastestKmPerSecond: passes.length
      ? Math.max(...passes.map((pass) => pass.kmPerSecond))
      : undefined,
  };
};
