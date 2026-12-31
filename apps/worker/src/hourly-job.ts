import {
  type CloseApproaches,
  type Pass,
  type PathPoint,
  closeApproachesSchema,
} from "@neo-monitor/api-contract";

import { brightestMagnitude } from "./calculations/brightness.ts";
import { passesInWindow } from "./calculations/passes.ts";
import { sunDirections } from "./calculations/sun-directions.ts";
import { thinPath } from "./calculations/thin-path.ts";
import {
  type TrackingWindow,
  trackingWindow,
} from "./calculations/tracking-window.ts";
import {
  isUncertainPath,
  maxUncertaintyKm,
} from "./calculations/uncertain-path.ts";
import { KM_PER_AU } from "./calculations/units.ts";
import type { JplEnv } from "./env.ts";
import { fetchCloseApproachList } from "./jpl/close-approach-list.ts";
import {
  type HorizonsPath,
  fetchAsteroidPath,
  fetchMoonPath,
  fetchSunPath,
} from "./jpl/horizons.ts";
import { saveWeek } from "./saved-week.ts";

/** Adds the path and brightness. Without positions from JPL, both stay `null` */
async function withPath(
  pass: Pass,
  sun: PathPoint[],
  window: TrackingWindow,
): Promise<Pass> {
  const missDistanceAu = pass.missDistanceAu.best;
  let received: HorizonsPath;
  try {
    received = await fetchAsteroidPath(pass.designation, missDistanceAu, window);
  } catch (error) {
    console.error(`No path for ${pass.designation}`, error);
    return pass;
  }

  const uncertaintyKm = maxUncertaintyKm(received.sigmas);
  return {
    ...pass,
    brightestMagnitude: brightestMagnitude(pass.h, received.points, sun),
    path: {
      points: thinPath(received.points),
      maxUncertaintyKm:
        uncertaintyKm === null ? null : Math.round(uncertaintyKm),
      isUncertain: isUncertainPath(uncertaintyKm, missDistanceAu * KM_PER_AU),
    },
  };
}

/** Gets the week's passes and paths from JPL and saves them */
export async function refreshSavedWeek(env: JplEnv): Promise<void> {
  const now = new Date();
  const window = trackingWindow(now);

  // JPL allows one request at a time
  const listed = await fetchCloseApproachList(window, { onlyPhas: false });
  const phas = await fetchCloseApproachList(window, { onlyPhas: true });
  const moon = await fetchMoonPath(window);
  const sun = await fetchSunPath(window);

  const passes: Pass[] = [];
  for (const pass of passesInWindow(
    listed,
    new Set(phas.map((pha) => pha.designation)),
    window,
  )) {
    passes.push(await withPath(pass, sun.points, window));
  }

  const week: CloseApproaches = {
    ...window,
    checkedAt: now.toISOString(),
    passes,
    moon: thinPath(moon.points),
    sun: sunDirections(sun.points),
  };
  // Throws if the week is invalid, so the last saved one stays and the run fails
  closeApproachesSchema.parse(week);
  await saveWeek(env, week);
}
