import type { TrackingWindow } from "../calculations/tracking-window.ts";

import { requestJpl } from "./request.ts";

const CAD_URL = "https://ssd-api.jpl.nasa.gov/cad.api";

/** JPL's list is incomplete beyond this. Its default is 0.05 AU, so always send it */
const MAX_DISTANCE_AU = "0.2";

/**
 * JPL reads dates as TDB, which is ahead of UTC. The request goes slightly past
 * both ends of the window, and the passes are filtered by their UTC time later.
 */
const MARGIN_MS = 60 * 60 * 1000;

const jplDate = (ms: number) => new Date(ms).toISOString().slice(0, 19);

/** One row of JPL's close-approach list */
export type ListedPass = {
  designation: string;
  /** Changes when JPL recalculates the orbit. `null` when it can't be read */
  orbitId: string | null;
  fullName: string;
  tdbJulianDate: number;
  timeSigma: string | null;
  distanceAu: { best: number; min: number; max: number };
  speedKmPerSecond: number;
  h: number | null;
  diameterKm: number | null;
};

const unexpected = (problem: string) =>
  new Error(`Unexpected close-approach list from JPL: ${problem}`);

function parseRow(fields: unknown[], row: unknown[]): ListedPass {
  const optionalText = (name: string) => {
    const value = row[fields.indexOf(name)];
    if (value === null) return null;
    if (typeof value !== "string" || value.trim() === "") {
      throw unexpected(`${name} is ${JSON.stringify(value)}`);
    }
    return value;
  };
  // Only decides which paths to fetch, so a problem here must not fail the list
  const orbitId = row[fields.indexOf("orbit_id")];
  const text = (name: string) => {
    const value = optionalText(name);
    if (value === null) throw unexpected(`${name} is missing`);
    return value;
  };
  const optionalNumber = (name: string) => {
    const value = optionalText(name);
    if (value === null) return null;
    const number = Number(value);
    if (!Number.isFinite(number)) throw unexpected(`${name} is "${value}"`);
    return number;
  };
  const number = (name: string) => {
    const value = optionalNumber(name);
    if (value === null) throw unexpected(`${name} is missing`);
    return value;
  };

  return {
    designation: text("des"),
    orbitId: typeof orbitId === "string" && orbitId.trim() ? orbitId : null,
    fullName: text("fullname"),
    tdbJulianDate: number("jd"),
    timeSigma: optionalText("t_sigma_f"),
    distanceAu: {
      best: number("dist"),
      min: number("dist_min"),
      max: number("dist_max"),
    },
    speedKmPerSecond: number("v_rel"),
    h: optionalNumber("h"),
    diameterKm: optionalNumber("diameter"),
  };
}

function parseList(body: unknown): ListedPass[] {
  const { count, fields, data } = (body ?? {}) as Record<string, unknown>;
  // JPL may leave out fields and data when nothing matches. Not confirmed yet
  if (String(count) === "0" && data === undefined) return [];
  if (!Array.isArray(fields) || !Array.isArray(data)) {
    throw unexpected("no fields or data");
  }
  if (String(data.length) !== String(count)) {
    throw unexpected(`${data.length} rows, but a count of ${String(count)}`);
  }
  return data.map((row: unknown[]) => parseRow(fields, row));
}

/** An empty week never happens, so it means something went wrong */
function parsePasses(body: unknown): ListedPass[] {
  const passes = parseList(body);
  if (passes.length === 0) throw unexpected("no passes");
  return passes;
}

/** Asteroids passing within 0.2 AU in the window, and slightly outside it */
export function fetchCloseApproachList(
  { start, end }: TrackingWindow,
  { onlyPhas }: { onlyPhas: boolean },
  signal: AbortSignal,
): Promise<ListedPass[]> {
  const url = new URL(CAD_URL);
  url.search = new URLSearchParams({
    "date-min": jplDate(Date.parse(start) - MARGIN_MS),
    "date-max": jplDate(Date.parse(`${end}T23:59:59Z`) + MARGIN_MS),
    "dist-max": MAX_DISTANCE_AU,
    kind: "a", // Asteroids, not comets
    fullname: "true",
    diameter: "true",
    ...(onlyPhas && { pha: "true" }),
  }).toString();
  return requestJpl(url, onlyPhas ? parseList : parsePasses, signal);
}
