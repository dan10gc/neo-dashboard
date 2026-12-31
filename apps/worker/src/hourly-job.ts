import type { Pass, PathPoint } from "@neo-monitor/api-contract";

import {
  brightestMagnitude,
  brightestMinusH,
} from "./calculations/brightness.ts";
import { type PassWithOrbit, passesInWindow } from "./calculations/passes.ts";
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
  fetchAsteroidPath,
  fetchMoonPath,
  fetchSunPath,
} from "./jpl/horizons.ts";
import {
  type PathDetails,
  type SavedWeek,
  readSavedWeekForJob,
  saveWeek,
} from "./saved-week.ts";

/** Cloudflare stops the job after 15 minutes, without saving */
const TIME_LIMIT_MS = 10 * 60 * 1000;

/** A path as the API returns it, and what the job must remember about it */
type KnownPath = { path: NonNullable<Pass["path"]>; details: PathDetails };

async function fetchPath(
  { designation, missDistanceAu }: Pass,
  sunPath: PathPoint[],
  window: TrackingWindow,
  signal: AbortSignal,
): Promise<KnownPath> {
  const { points, sigmas, orbitId } = await fetchAsteroidPath(
    designation,
    missDistanceAu.best,
    window,
    signal,
  );
  const uncertaintyKm = maxUncertaintyKm(sigmas);
  return {
    path: {
      points: thinPath(points),
      maxUncertaintyKm:
        uncertaintyKm === null ? null : Math.round(uncertaintyKm),
      isUncertain: isUncertainPath(
        uncertaintyKm,
        missDistanceAu.best * KM_PER_AU,
      ),
    },
    details: { orbitId, brightestMinusH: brightestMinusH(points, sunPath) },
  };
}

/** The Moon and the Sun, which are the same all week */
async function fetchMoonAndSun(window: TrackingWindow, signal: AbortSignal) {
  const moon = await fetchMoonPath(window, signal);
  const sun = await fetchSunPath(window, signal);
  return {
    moon: thinPath(moon.points),
    sunPath: thinPath(sun.points),
    directions: sunDirections(sun.points),
  };
}

/** Every saved path, by designation */
function knownPaths({ week, job }: SavedWeek) {
  const known = new Map<string, KnownPath>();
  for (const { designation, path } of week.passes) {
    const details = job.paths[designation];
    if (path && details) known.set(designation, { path, details });
  }
  return known;
}

/** Whether a path is from the orbit that JPL's list has now */
const isCurrent = (known: KnownPath | undefined, orbitId: string | null) =>
  known !== undefined && orbitId !== null && known.details.orbitId === orbitId;

/** Passes without a path come first, because changed orbits still have one */
function passesToFetch(
  passes: PassWithOrbit[],
  paths: Map<string, KnownPath>,
): Pass[] {
  const isMissing = (pass: Pass) => !paths.has(pass.designation);
  return passes
    .filter(
      ({ pass, orbitId }) => !isCurrent(paths.get(pass.designation), orbitId),
    )
    .map(({ pass }) => pass)
    .sort(
      (a, b) =>
        Number(isMissing(b)) - Number(isMissing(a)) ||
        a.missDistanceAu.best - b.missDistanceAu.best,
    );
}

/** The path and brightness stay `null` without a path from JPL */
const withPath = (pass: Pass, known: KnownPath | undefined): Pass =>
  known
    ? {
        ...pass,
        path: known.path,
        brightestMagnitude: brightestMagnitude(
          pass.h,
          known.details.brightestMinusH,
        ),
      }
    : pass;

async function refresh(env: JplEnv, signal: AbortSignal): Promise<void> {
  const now = new Date();
  const window = trackingWindow(now);
  const last = await readSavedWeekForJob(env);
  // Paths of another week don't cover this one
  const isSameWeek =
    last?.week.start === window.start && last.week.end === window.end;
  const saved = isSameWeek ? last : null;

  // JPL allows one request at a time
  const listed = await fetchCloseApproachList(
    window,
    { onlyPhas: false },
    signal,
  );
  const phas = await fetchCloseApproachList(window, { onlyPhas: true }, signal);
  const { moon, sunPath, directions } = saved
    ? {
        moon: saved.week.moon,
        sunPath: saved.job.sunPath,
        directions: saved.week.sun,
      }
    : await fetchMoonAndSun(window, signal);

  const passes = passesInWindow(
    listed,
    new Set(phas.map((pha) => pha.designation)),
    window,
  );
  const paths = saved ? knownPaths(saved) : new Map<string, KnownPath>();
  const toFetch = passesToFetch(passes, paths);
  for (const [i, pass] of toFetch.entries()) {
    if (signal.aborted) {
      const rest = toFetch.slice(i).map(({ designation }) => designation);
      console.error(`Time limit reached before the paths of ${rest.join(", ")}`);
      break;
    }
    try {
      paths.set(pass.designation, await fetchPath(pass, sunPath, window, signal));
    } catch (error) {
      // A path from the previous orbit stays until the new one arrives
      console.error(`No new path for ${pass.designation}`, error);
    }
  }

  await saveWeek(env, {
    week: {
      ...window,
      checkedAt: now.toISOString(),
      passes: passes.map(({ pass }) =>
        withPath(pass, paths.get(pass.designation)),
      ),
      moon,
      sun: directions,
    },
    job: {
      sunPath,
      paths: Object.fromEntries(
        passes.flatMap(({ pass: { designation } }) => {
          const known = paths.get(designation);
          return known ? [[designation, known.details]] : [];
        }),
      ),
    },
  });
}

/**
 * Gets what changed since the last run from JPL, and saves the week. At the
 * time limit it saves without the remaining paths, or fails if it doesn't have
 * the lists, the Moon and the Sun yet.
 */
export async function refreshSavedWeek(env: JplEnv): Promise<void> {
  const limit = new AbortController();
  const timer = setTimeout(
    () => limit.abort(new Error("The hourly job reached its time limit")),
    TIME_LIMIT_MS,
  );
  try {
    await refresh(env, limit.signal);
  } finally {
    clearTimeout(timer);
  }
}
