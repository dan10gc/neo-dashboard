import type { PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";
import { describe, expect, it } from "vitest";

import {
  recordedPoints,
  recordedVt4,
  recordedWeek,
} from "../../test/recorded-paths.ts";

import { thinPath } from "./thin-path.ts";

const largestErrorKm = (thinned: PathPoint[], received: PathPoint[]) =>
  Math.max(
    ...received.map(([minute, x, y, z]) => {
      const [cx, cy, cz] = positionAt(thinned, minute);
      return Math.hypot(cx - x, cy - y, cz - z);
    }),
  );

const longestGapMinutes = (path: PathPoint[]) =>
  Math.max(...path.slice(1).map(([minute], i) => minute - path[i][0]));

const asteroidsAndMoon = Object.keys(recordedWeek).filter((c) => c !== "10");

describe("thinPath", () => {
  it.each(asteroidsAndMoon)("keeps %s within 1 km of JPL's points", (command) => {
    const received = recordedPoints(command);

    const thinned = thinPath(received);

    expect(largestErrorKm(thinned, received)).toBeLessThanOrEqual(1);
    expect(longestGapMinutes(thinned)).toBeLessThanOrEqual(24 * 60);
    expect(thinned[0][0]).toBe(0);
    expect(thinned.at(-1)?.[0]).toBe(7 * 24 * 60);
    // 8 is the fewest that a week allows with no gap over 24 hours
    expect(thinned.length).toBeLessThanOrEqual(12);
  });

  it("keeps more points where a very close pass bends the path", () => {
    const thinned = thinPath(recordedVt4);

    expect(largestErrorKm(thinned, recordedVt4)).toBeLessThanOrEqual(1);
    expect(longestGapMinutes(thinned)).toBeLessThanOrEqual(24 * 60);
    // The fewest possible, found by trying every combination
    expect(thinned).toHaveLength(42);
  });

  it("keeps both ends of a path with nothing to drop", () => {
    const [first, second] = recordedPoints("DES=2026 YP;");

    expect(thinPath([first, second])).toHaveLength(2);
    expect(thinPath([first])).toHaveLength(1);
  });
});
