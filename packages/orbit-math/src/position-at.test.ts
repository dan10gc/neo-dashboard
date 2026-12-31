import type { PathPoint } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { positionAt } from "./index.ts";

/** 2026 YP from JPL Horizons, every 6 hours from 2026-12-26 00:00 UTC */
const midnight: PathPoint = [
  0, 327144.5528, 373403.7859, 344043.1833, -1.167025525, -1.581191827, 1.177803071,
];
const sixHours: PathPoint = [
  360, 301796.4155, 339090.8852, 369324.645, -1.18004161, -1.595927936, 1.162664881,
];
const noon: PathPoint = [
  720, 276166.9644, 304460.9799, 394252.3024, -1.19302674, -1.610484153, 1.14502999,
];

const distanceKm = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("positionAt", () => {
  it("is JPL's position at each point", () => {
    const path = [midnight, sixHours, noon];

    expect(positionAt(path, 0)).toEqual(midnight.slice(1, 4));
    expect(positionAt(path, 360)).toEqual(sixHours.slice(1, 4));
    expect(positionAt(path, 720)).toEqual(noon.slice(1, 4));
  });

  it("follows the real path between points", () => {
    // Halfway along a straight line is about 125 km from JPL's position
    const position = positionAt([midnight, noon], 360);

    expect(distanceKm(position, sixHours.slice(1, 4))).toBeLessThan(1);
  });

  it("uses the two points around the time", () => {
    // Speeding up from rest at 0.002 km/s², so x = 0.001 t²
    const path = [0, 1, 2, 3].map(
      (minute): PathPoint => [minute, 3.6 * minute ** 2, 0, 0, 0.12 * minute, 0, 0],
    );

    expect(positionAt(path, 0.5)[0]).toBeCloseTo(0.9);
    expect(positionAt(path, 1.5)[0]).toBeCloseTo(8.1);
    expect(positionAt(path, 2.5)[0]).toBeCloseTo(22.5);
  });

  it("stays at the ends for times outside the path", () => {
    expect(positionAt([midnight, noon], -10)).toEqual(midnight.slice(1, 4));
    expect(positionAt([midnight, noon], 800)).toEqual(noon.slice(1, 4));
  });

  it("needs at least one point", () => {
    expect(() => positionAt([], 0)).toThrow("no points");
  });
});
