import type { PathPoint } from "@neo-monitor/api-contract";

import {
  DAY_MINUTES,
  DAY_MS,
  UNIX_EPOCH_JULIAN_DATE,
} from "../calculations/time.ts";
import {
  type TrackingWindow,
  windowEnd,
} from "../calculations/tracking-window.ts";
import type { PositionSigma } from "../calculations/uncertain-path.ts";
import { KM_PER_AU, KM_PER_LD } from "../calculations/units.ts";

import { requestJpl } from "./request.ts";

const HORIZONS_URL = "https://ssd.jpl.nasa.gov/api/horizons.api";

/** Below this, a pass bends so sharply that it needs a point every minute */
const VERY_CLOSE_KM = 20_000;

type StepSize = "1h" | "5m" | "1m";

type Target = {
  /** How Horizons is asked for it */
  command: string;
  /** Whether a name in the response is the one we asked for */
  matches: (name: string) => boolean;
  step: StepSize;
};

/** Positions from Earth's center in the ecliptic plane, for the whole week */
export type HorizonsPath = {
  points: PathPoint[];
  /** For each point, or `null` where JPL gives none */
  sigmas: (PositionSigma | null)[];
  /** The orbit it was calculated from, as in JPL's list. `null` if not given */
  orbitId: string | null;
};

const unexpected = (problem: string) =>
  new Error(`Unexpected positions from JPL: ${problem}`);

function parseNumber(text: string | undefined) {
  const value = Number(text);
  if (!text?.trim() || !Number.isFinite(value)) {
    throw unexpected(`"${text}" is not a number`);
  }
  return value;
}

/** Without an uncertainty, all three values are "n.a." */
function parseSigma(cells: string[]): PositionSigma | null {
  if (cells.every((cell) => cell.trim() === "n.a.")) return null;
  const [along, across, normal] = cells;
  return [parseNumber(along), parseNumber(across), parseNumber(normal)];
}

/** The lines between the markers, without the debug lines mixed into them */
function tableLines(text: string) {
  const table = /^\$\$SOE$(.*)^\$\$EOE$/ms.exec(text)?.[1];
  // An unknown name returns status 200 and a message instead of a table
  if (table === undefined) throw unexpected("no table");
  return table
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.startsWith("Calling"));
}

function parsePath(
  body: unknown,
  matches: Target["matches"],
  window: TrackingWindow,
): HorizonsPath {
  const { result } = (body ?? {}) as Record<string, unknown>;
  if (typeof result !== "string") throw unexpected("no text");

  const lines = tableLines(result);
  const name = /^Target body name: (.*?)\s*\{/m.exec(result)?.[1];
  if (name === undefined || !matches(name)) {
    throw unexpected(`they are for "${name}"`);
  }

  const startMs = Date.parse(window.start);
  const startJulianDate = startMs / DAY_MS + UNIX_EPOCH_JULIAN_DATE;
  // "{source: JPL#3}". The Moon and the Sun have "{source: DE441}"
  const orbitId =
    /^Target body name: .*\{source: JPL#(\S+?)\}/m.exec(result)?.[1] ?? null;
  const path: HorizonsPath = { points: [], sigmas: [], orbitId };
  for (const line of lines) {
    // Julian date, calendar date, position, velocity, then the uncertainties
    const cells = line.split(",");
    const days = parseNumber(cells[0]) - startJulianDate;
    path.points.push([
      Math.round(days * DAY_MINUTES),
      parseNumber(cells[2]),
      parseNumber(cells[3]),
      parseNumber(cells[4]),
      parseNumber(cells[5]),
      parseNumber(cells[6]),
      parseNumber(cells[7]),
    ]);
    path.sigmas.push(parseSigma(cells.slice(8, 11)));
  }

  const minutes = path.points.map(([minute]) => minute);
  const weekMinutes = (windowEnd(window).getTime() - startMs) / 60_000;
  if (minutes[0] !== 0 || minutes.at(-1) !== weekMinutes) {
    throw unexpected("they don't cover the week");
  }
  if (minutes.some((minute, i) => i > 0 && minute <= minutes[i - 1])) {
    throw unexpected("they are out of order");
  }
  return path;
}

function fetchPath(
  { command, matches, step }: Target,
  window: TrackingWindow,
  signal: AbortSignal,
): Promise<HorizonsPath> {
  const settings = {
    COMMAND: command,
    EPHEM_TYPE: "VECTORS",
    CENTER: "500@399", // Earth's center
    REF_PLANE: "ECLIPTIC",
    TIME_TYPE: "UT",
    OUT_UNITS: "KM-S",
    VEC_TABLE: "2a", // Position, velocity and their uncertainties
    VEC_CORR: "NONE", // Where it is, not where its light shows it
    CSV_FORMAT: "YES",
    START_TIME: `${window.start} 00:00`,
    STOP_TIME: `${windowEnd(window).toISOString().slice(0, 10)} 00:00`,
    STEP_SIZE: step,
  };
  const url = new URL(HORIZONS_URL);
  url.searchParams.set("format", "json");
  for (const [name, value] of Object.entries(settings)) {
    url.searchParams.set(name, `'${value}'`);
  }
  return requestJpl(url, (body) => parsePath(body, matches, window), signal);
}

function stepFor(missDistanceKm: number): StepSize {
  if (missDistanceKm < VERY_CLOSE_KM) return "1m";
  return missDistanceKm < KM_PER_LD ? "5m" : "1h";
}

/** `designation` and the distance are from JPL's close-approach list */
export function fetchAsteroidPath(
  designation: string,
  missDistanceAu: number,
  window: TrackingWindow,
  signal: AbortSignal,
): Promise<HorizonsPath> {
  const isNumbered = /^\d+$/.test(designation);
  return fetchPath(
    {
      // Without the semicolon, 301 is the Moon instead of an asteroid
      command: isNumbered ? `${designation};` : `DES=${designation};`,
      // "5693 (1993 EA)", or "(2026 YP)" for one without a number
      matches: (name) =>
        isNumbered
          ? name.split(" ")[0] === designation
          : name.includes(`(${designation})`),
      step: stepFor(missDistanceAu * KM_PER_AU),
    },
    window,
    signal,
  );
}

export const fetchMoonPath = (window: TrackingWindow, signal: AbortSignal) =>
  fetchPath(
    { command: "301", matches: (name) => name === "Moon (301)", step: "1h" },
    window,
    signal,
  );

export const fetchSunPath = (window: TrackingWindow, signal: AbortSignal) =>
  fetchPath(
    { command: "10", matches: (name) => name === "Sun (10)", step: "1h" },
    window,
    signal,
  );
