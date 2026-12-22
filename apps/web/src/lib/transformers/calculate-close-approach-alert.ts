import type { NeoFeedResponse } from "@/types/neo";

/** 1 LD in AU, by the conversion behind the feed's own lunar distances */
const LUNAR_DISTANCE_AU = 1 / 389;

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
export interface ClosePass {
  name: string;
  /** Maximum estimated diameter in meters (rounded down) */
  diameter: number;
  /** Miss distance in LD */
  lunarDistances: number;
  /** UTC date of the pass (YYYY-MM-DD) */
  date: string;
}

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

  const passes = objects
    .flatMap((neo) =>
      neo.close_approach_data.map((approach) => ({
        isPha: neo.is_potentially_hazardous_asteroid,
        au: Number(approach.miss_distance.astronomical),
        kmPerSecond: Number(approach.relative_velocity.kilometers_per_second),
        summary: {
          name: neo.name,
          diameter: Math.floor(
            neo.estimated_diameter.meters.estimated_diameter_max
          ),
          lunarDistances: Number(approach.miss_distance.lunar),
          date: approach.close_approach_date,
        },
      }))
    )
    .sort((a, b) => a.au - b.au);

  const closestPha = passes.find((pass) => pass.isPha);
  const closestPhaAu = closestPha?.au ?? Infinity;

  return {
    // Never undefined, as the last level has no limit
    level: ALERT_LEVELS.find(({ maxAu }) => closestPhaAu <= maxAu)!,
    totalTracked: objects.length,
    totalPhas: objects.filter(
      (neo) => neo.is_potentially_hazardous_asteroid
    ).length,
    closestPha: closestPha?.summary,
    closestObject: passes.at(0)?.summary,
    fastestKmPerSecond: passes.length
      ? Math.max(...passes.map((pass) => pass.kmPerSecond))
      : undefined,
  };
};
