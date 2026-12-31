import type { Pass } from "@neo-monitor/api-contract";

import type { ListedPass } from "../jpl/close-approach-list.ts";

import { asteroidSize } from "./size.ts";
import { utcFromTdb } from "./tdb.ts";
import { type TrackingWindow, isInWindow } from "./tracking-window.ts";

/** JPL writes an unnamed asteroid as "(2026 YP)" */
const withoutBrackets = (name: string) => name.trim().replace(/^\((.*)\)$/, "$1");

/** Keeps the closer pass of an asteroid that has more than one */
function closestPerAsteroid<T extends { pass: ListedPass }>(passes: T[]): T[] {
  const closest = new Map<string, T>();
  for (const item of passes) {
    const { designation, distanceAu } = item.pass;
    const other = closest.get(designation);
    if (!other || distanceAu.best < other.pass.distanceAu.best) {
      closest.set(designation, item);
    }
  }
  return [...closest.values()];
}

/** A pass, and the orbit JPL's list has for its asteroid */
export type PassWithOrbit = { pass: Pass; orbitId: string | null };

/** The passes in the window, one per asteroid, in order of closest time */
export function passesInWindow(
  listed: ListedPass[],
  phaDesignations: Set<string>,
  window: TrackingWindow,
): PassWithOrbit[] {
  const inWindow = listed
    .map((pass) => ({ pass, closestAt: utcFromTdb(pass.tdbJulianDate) }))
    .filter(({ closestAt }) => isInWindow(closestAt, window));

  return closestPerAsteroid(inWindow)
    .sort((a, b) => a.closestAt.getTime() - b.closestAt.getTime())
    .map(({ pass, closestAt }) => ({
      orbitId: pass.orbitId,
      pass: {
        designation: pass.designation,
        fullName: withoutBrackets(pass.fullName),
        isPha: phaDesignations.has(pass.designation),
        closestAt: closestAt.toISOString(),
        closestAtSigma: pass.timeSigma,
        missDistanceAu: pass.distanceAu,
        speedKmPerSecond: pass.speedKmPerSecond,
        h: pass.h,
        brightestMagnitude: null,
        size: asteroidSize(pass.diameterKm, pass.h),
        path: null,
      },
    }));
}
