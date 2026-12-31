import type { CloseApproaches, Pass, Size } from "@neo-monitor/api-contract";

/** 1 LD in AU, from 384,400 km */
export const LUNAR_DISTANCE_AU = 384_400 / 149_597_870.7;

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
  /** `null` means the size is unknown */
  size: Size | null;
  lunarDistances: number;
  /** When the object is closest to Earth (Unix timestamp in ms) */
  time: number;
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

/** A pass's miss distance in LD, by JPL's best estimate */
export const toLunarDistances = (pass: Pass) =>
  pass.missDistanceAu.best / LUNAR_DISTANCE_AU;

/** The pass with the smallest miss distance, or `undefined` without passes */
export const findClosestPass = (passes: Pass[]) =>
  passes.reduce<Pass | undefined>(
    (a, b) => (a && a.missDistanceAu.best <= b.missDistanceAu.best ? a : b),
    undefined
  );

const toClosePass = (pass: Pass): ClosePass => ({
  name: pass.fullName,
  size: pass.size,
  lunarDistances: toLunarDistances(pass),
  time: Date.parse(pass.closestAt),
});

/**
 * Summarises the tracking window for the alert card. The level comes only from
 * the closest PHA's miss distance, by JPL's best estimate. It says nothing about
 * impact risk, which isn't in the data.
 */
export const assessCloseApproaches = ({
  passes,
}: Pick<CloseApproaches, "passes">): CloseApproachAssessment => {
  const phas = passes.filter((pass) => pass.isPha);
  const closestPha = findClosestPass(phas);
  const closestObject = findClosestPass(passes);
  const closestPhaAu = closestPha?.missDistanceAu.best ?? Infinity;

  return {
    // Never undefined, as the last level has no limit
    level: ALERT_LEVELS.find(({ maxAu }) => closestPhaAu <= maxAu)!,
    totalTracked: passes.length,
    totalPhas: phas.length,
    closestPha: closestPha && toClosePass(closestPha),
    closestObject: closestObject && toClosePass(closestObject),
    fastestKmPerSecond: passes.length
      ? Math.max(...passes.map((pass) => pass.speedKmPerSecond))
      : undefined,
  };
};
