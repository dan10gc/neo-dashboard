import type { PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";
import { describe, expect, it } from "vitest";

import { savedPass, savedWeek } from "@/test/fixtures/saved-week";

import { type ScenePosition, toScenePosition } from "./scale";
import { tracePath } from "./trace-path";

const WEEK = 7 * 24 * 60;

/**
 * Straight in at 10 km/s, turned by 60° within an hour as Earth pulls it round,
 * and straight out again
 */
const sharpTurn: PathPoint[] = (() => {
  const before = WEEK / 2 - 30;
  const after = WEEK / 2 + 30;
  const out = [10 * Math.cos(Math.PI / 3), -10 * Math.sin(Math.PI / 3)];
  return [
    [0, -18_000 - before * 600, 10_000, 0, 10, 0, 0],
    [before, -18_000, 10_000, 0, 10, 0, 0],
    [after, 9_000, -5_000, 0, out[0], out[1], 0],
    [
      WEEK,
      9_000 + (WEEK - after) * 60 * out[0],
      -5_000 + (WEEK - after) * 60 * out[1],
      0,
      out[0],
      out[1],
      0,
    ],
  ];
})();

/** How far a point is from the line between two others */
const distanceToLine = (p: ScenePosition, a: ScenePosition, b: ScenePosition) => {
  const ab = b.map((value, i) => value - a[i]);
  const ap = p.map((value, i) => value - a[i]);
  const dot = ab.reduce((sum, value, i) => sum + value * ap[i], 0);
  const length = ab.reduce((sum, value) => sum + value * value, 0);
  const t = length ? Math.min(1, Math.max(0, dot / length)) : 0;
  return Math.hypot(...ap.map((value, i) => value - t * ab[i]));
};

/** The furthest that the drawn lines are from the path, checked every minute */
const largestGap = (points: readonly PathPoint[]) => {
  const drawn = tracePath(points, WEEK);
  return Math.max(
    ...Array.from({ length: WEEK + 1 }, (_, minute) => {
      const position = toScenePosition(positionAt(points, minute));
      return Math.min(
        ...drawn
          .slice(1)
          .map((to, i) => distanceToLine(position, drawn[i], to))
      );
    })
  );
};

describe("tracePath", () => {
  it("goes from the start of the week to its end", () => {
    const { points } = savedPass("5693").path!;
    const traced = tracePath(points, WEEK);

    expect(traced[0]).toEqual(toScenePosition(positionAt(points, 0)));
    expect(traced.at(-1)).toEqual(toScenePosition(positionAt(points, WEEK)));
  });

  it("has at least one point per hour, and more near Earth", () => {
    expect(tracePath(savedWeek.moon, WEEK).length).toBeGreaterThanOrEqual(169);
    expect(tracePath(sharpTurn, WEEK).length).toBeGreaterThan(170);
  });

  it.each([
    ["the week's closest asteroid", savedPass("2026 YP").path!.points],
    ["an asteroid that turns sharply near Earth", sharpTurn],
  ])("follows the path of %s", (_, points) => {
    // A thousandth of the scene is less than a pixel
    expect(largestGap(points)).toBeLessThan(0.001);
  });
});
