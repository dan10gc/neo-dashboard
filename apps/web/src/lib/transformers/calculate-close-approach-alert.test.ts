import type { Pass } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { savedWeek } from "@/test/fixtures/saved-week";

import { assessCloseApproaches } from "./calculate-close-approach-alert";

interface TestPass {
  name?: string;
  isPha?: boolean;
  au?: number;
  speedKmPerSecond?: number;
}

const pass = ({
  name = "2026 AA",
  isPha = false,
  au = 0.2,
  speedKmPerSecond = 10,
}: TestPass): Pass => ({
  ...savedWeek.passes[0],
  designation: name,
  fullName: name,
  isPha,
  missDistanceAu: { best: au, min: au / 10, max: au * 10 },
  speedKmPerSecond,
});

const assess = (...passes: TestPass[]) =>
  assessCloseApproaches({ ...savedWeek, passes: passes.map(pass) });

describe("assessCloseApproaches", () => {
  it.each([
    { au: 0.1000001, score: 1, name: "Routine" },
    { au: 0.1, score: 2, name: "Tracked" },
    { au: 0.0500001, score: 2, name: "Tracked" },
    { au: 0.05, score: 3, name: "Close" },
    { au: 0.0100001, score: 3, name: "Close" },
    { au: 0.01, score: 4, name: "Very close" },
    // 1 LD is 384,400 km, or 0.0025696 AU
    { au: 0.00257, score: 4, name: "Very close" },
    { au: 0.002569, score: 5, name: "Inside the Moon's orbit" },
    { au: 0.0001, score: 5, name: "Inside the Moon's orbit" },
  ])("is level $score $name for a PHA at $au AU", ({ au, score, name }) => {
    expect(assess({ isPha: true, au }).level).toMatchObject({ score, name });
  });

  it("takes the level from the closest PHA, not from closer objects", () => {
    const { level, closestPha, closestObject } = assess(
      { name: "Far PHA", isPha: true, au: 0.3 },
      { name: "Closest PHA", isPha: true, au: 0.04 },
      { name: "Closer object", au: 0.001 },
      { name: "Another PHA", isPha: true, au: 0.09 }
    );

    expect(level.score).toBe(3);
    expect(closestPha?.name).toBe("Closest PHA");
    expect(closestObject?.name).toBe("Closer object");
  });

  it("is level 1 with no PHA when no object is one, however close they pass", () => {
    const { level, closestPha, closestObject, totalPhas } = assess({
      name: "Near",
      au: 0.001,
    });

    expect(level).toMatchObject({ score: 1, name: "Routine" });
    expect(closestPha).toBeUndefined();
    expect(totalPhas).toBe(0);
    expect(closestObject?.name).toBe("Near");
  });

  it("is level 1 with no passes at all", () => {
    expect(assess()).toMatchObject({
      level: { score: 1 },
      totalTracked: 0,
      totalPhas: 0,
      closestPha: undefined,
      closestObject: undefined,
      fastestKmPerSecond: undefined,
    });
  });

  it("takes the fastest speed from any object", () => {
    const { fastestKmPerSecond } = assess(
      { isPha: true, speedKmPerSecond: 9.5 },
      { speedKmPerSecond: 28.17 },
      { speedKmPerSecond: 10.2 }
    );

    expect(fastestKmPerSecond).toBe(28.17);
  });

  it("describes the saved week of 34 passes", () => {
    expect(assessCloseApproaches(savedWeek)).toEqual({
      level: expect.objectContaining({ score: 2, name: "Tracked" }) as unknown,
      totalTracked: 34,
      totalPhas: 2,
      closestPha: {
        name: "5693 (1993 EA)",
        size: { kind: "estimated", minMeters: 1171, maxMeters: 2618.4 },
        lunarDistances: expect.closeTo(20.65, 2) as number,
        time: Date.parse("2026-12-30T10:19:56Z"),
      },
      closestObject: {
        name: "2026 YP",
        size: { kind: "estimated", minMeters: 3.5, maxMeters: 7.8 },
        lunarDistances: expect.closeTo(1.41, 2) as number,
        time: Date.parse("2026-12-27T10:04:07Z"),
      },
      fastestKmPerSecond: expect.closeTo(41.51, 2) as number,
    });
  });
});
