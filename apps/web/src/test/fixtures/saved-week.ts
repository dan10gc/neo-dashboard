import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";
import response from "@neo-monitor/api-contract/saved";

/**
 * The API's response for the week of Dec 26, 2026: 34 passes, 2 of them PHAs.
 * The Worker's tests produce it and check that it is up to date.
 */
export const savedWeek = response as unknown as CloseApproaches;

/** A pass of the saved week, by its designation */
export const savedPass = (designation: string) =>
  savedWeek.passes.find((pass) => pass.designation === designation)!;

const closestPha = savedWeek.passes
  .filter((pass) => pass.isPha)
  .reduce((a, b) => (a.missDistanceAu.best <= b.missDistanceAu.best ? a : b));

/** The saved week, with changes to the PHA that sets the alert level */
export const weekWithClosestPha = (
  changes: Partial<Pass>
): CloseApproaches => ({
  ...savedWeek,
  passes: savedWeek.passes.map((pass) =>
    pass === closestPha ? { ...pass, ...changes } : pass
  ),
});

/** The saved week, where some asteroids have no path */
export const weekWithoutPaths = (
  ...designations: string[]
): CloseApproaches => ({
  ...savedWeek,
  passes: savedWeek.passes.map((pass) =>
    designations.includes(pass.designation) ? { ...pass, path: null } : pass
  ),
});
