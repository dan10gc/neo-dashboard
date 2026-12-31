import type { PathPoint } from "@neo-monitor/api-contract";

import vt4 from "./fixtures/jpl/jpl-horizons-vectors-2020-VT4.json";
import week from "./fixtures/jpl/jpl-horizons-vectors-2026-12-26.json";

/** minute, position, velocity, and 1-sigma uncertainties or `null` */
export type RecordedRow = (number | null)[];
export type RecordedTarget = { name: string; rows: RecordedRow[] };

/** What Horizons returned for the week of Dec 26, by the `COMMAND` sent */
export const recordedWeek: Record<string, RecordedTarget> = week.targets;

/** What `COMMAND` must be for a designation in JPL's close-approach list */
export const commandFor = (designation: string) =>
  /^\d+$/.test(designation) ? `${designation};` : `DES=${designation};`;

const points = ({ rows }: RecordedTarget) =>
  rows.map((row) => row.slice(0, 7) as PathPoint);

export const recordedPoints = (command: string) =>
  points(recordedWeek[command]);

/** Passed 6,753 km from Earth's center, which bent its path by 59° */
export const recordedVt4 = points(vt4);
