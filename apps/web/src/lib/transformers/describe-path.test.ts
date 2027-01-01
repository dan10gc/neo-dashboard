import type { Pass, PathPoint } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { savedPass, savedWeek } from "@/test/fixtures/saved-week";

import { describeDistanceAt, describePath } from "./describe-path";

const KM_PER_LD = 384_400;
const DAY = 24 * 60;

const describeSaved = (designation: string) =>
  describePath(savedWeek, savedPass(designation))!;

/** The saved week, with the Sun towards +x all week */
const week = {
  ...savedWeek,
  sun: [0, 7 * DAY].map((minute) => ({
    minute,
    direction: [1, 0, 0] as [number, number, number],
  })),
};
const passAlong = (points: PathPoint[], changes: Partial<Pass> = {}): Pass => ({
  ...savedWeek.passes[0],
  closestAt: "2026-12-26T00:00:00.000Z",
  path: { points, maxUncertaintyKm: 100, isUncertain: false },
  ...changes,
});
/** An asteroid that starts at a position and moves, in LD and LD a day */
const straight = (
  [x, y, z]: number[],
  [vx, vy, vz]: number[] = [0, 0, 0],
  changes?: Partial<Pass>
) => {
  const at = (day: number): PathPoint => [
    day * DAY,
    (x + vx * day) * KM_PER_LD,
    (y + vy * day) * KM_PER_LD,
    (z + vz * day) * KM_PER_LD,
    ...([vx, vy, vz].map((v) => (v * KM_PER_LD) / 86_400) as [number, number, number]),
  ];
  return passAlong([at(0), at(7)], changes);
};
const degrees = (angle: number) => (angle * Math.PI) / 180;

describe("describePath", () => {
  it("has nothing to say without a path", () => {
    expect(describePath(week, passAlong([], { path: null }))).toBeNull();
  });

  describe("distance for each day", () => {
    it("is the closest within each UTC day, and the miss distance on the day of the pass", () => {
      // 3 LD to the side, passing at noon on Dec 28 at 4 LD a day
      const pass = straight([3, -10, 0], [0, 4, 0], {
        closestAt: "2026-12-28T12:00:00.000Z",
        missDistanceAu: { best: 0.0078, min: 0.007, max: 0.008 },
      });

      const { days } = describePath(week, pass)!;

      expect(days.map(({ date }) => date)).toEqual([
        "2026-12-26",
        "2026-12-27",
        "2026-12-28",
        "2026-12-29",
        "2026-12-30",
        "2026-12-31",
        "2027-01-01",
      ]);
      // 6 LD along the path at the end of the first day: √(3² + 6²)
      const lunarDistances = days.map((day) => day.lunarDistances);
      expect(lunarDistances[0]).toBeCloseTo(6.708, 3);
      expect(lunarDistances[1]).toBeCloseTo(3.606, 3);
      expect(lunarDistances[3]).toBeCloseTo(3.606, 3);
      expect(lunarDistances[4]).toBeCloseTo(6.708, 3);
      expect(days[2].missDistanceAu).toBe(0.0078);
      expect(lunarDistances[2]).toBeCloseTo(3.0355, 3);
      // 6.708 LD of 384,400 km
      expect(days[0].missDistanceAu).toBeCloseTo(0.017237, 5);
    });

    it("follows the closest object of the saved week", () => {
      expect(
        describeSaved("2026 YP").days.map((day) => day.lunarDistances.toFixed(1))
      ).toEqual(["1.4", "1.4", "1.4", "1.6", "1.9", "2.2", "2.6"]);
    });
  });

  describe("curve", () => {
    it("follows the distance through the week, with the miss distance at its closest", () => {
      // 3 LD to the side, passing on Dec 28 at 12:20, between two whole hours
      const pass = straight([3, -10.05556, 0], [0, 4, 0], {
        closestAt: "2026-12-28T12:20:00.000Z",
        missDistanceAu: { best: 0.0078, min: 0.007, max: 0.008 },
      });

      const { curve } = describePath(week, pass)!;

      const minutes = curve.map((point) => point.minute);
      expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
      expect(minutes.at(-1)).toBe(7 * DAY);
      expect(curve[0]).toEqual({
        minute: 0,
        lunarDistances: expect.closeTo(10.4936, 3) as number,
        isClosest: false,
      });
      expect(curve.filter((point) => point.isClosest)).toEqual([
        {
          minute: 2.5 * DAY + 20,
          lunarDistances: expect.closeTo(3.0355, 3) as number,
          isClosest: true,
        },
      ]);
    });

    it("has one point for a pass on a whole hour", () => {
      const { curve } = describePath(week, straight([3, 0, 0]))!;

      expect(curve).toHaveLength(7 * 24 + 1);
      expect(curve[0].isClosest).toBe(true);
    });
  });

  describe("direction", () => {
    const directionAt = (sunAngle: number, planeAngle = 45) =>
      describePath(
        week,
        straight([
          10 * Math.cos(degrees(sunAngle)),
          10 * Math.sin(degrees(sunAngle)),
          10 * Math.tan(degrees(planeAngle)),
        ])
      )!.direction;

    it.each([
      { angle: 0, side: "on the side of Earth facing the Sun" },
      { angle: 59.9, side: "on the side of Earth facing the Sun" },
      { angle: 60.1, side: "to the side of Earth, as seen from the Sun" },
      { angle: 119.9, side: "to the side of Earth, as seen from the Sun" },
      { angle: 120.1, side: "on the side of Earth facing away from the Sun" },
      { angle: 180, side: "on the side of Earth facing away from the Sun" },
    ])("is $side at $angle° from the Sun", ({ angle, side }) => {
      expect(directionAt(angle, 0)).toBe(
        `At its closest, it's ${side}, close to the plane of Earth's orbit.`
      );
    });

    it.each([
      { angle: 5.1, plane: "above" },
      { angle: 4.9, plane: "close to" },
      { angle: -4.9, plane: "close to" },
      { angle: -5.1, plane: "below" },
    ])("is $plane the plane at $angle°", ({ angle, plane }) => {
      expect(directionAt(90, angle)).toContain(
        `, ${plane} the plane of Earth's orbit.`
      );
    });

    it("uses the Sun's direction at the time of the pass", () => {
      // It moves from 0° to 90° during the first day, so it's at 45° at noon
      const sun = [
        { minute: 0, direction: [1, 0, 0] as [number, number, number] },
        { minute: DAY, direction: [0, 1, 0] as [number, number, number] },
      ];
      const direction = (angle: number, closestAt: string) =>
        describePath(
          { ...week, sun },
          straight(
            [Math.cos(degrees(angle)), Math.sin(degrees(angle)), 0],
            undefined,
            { closestAt }
          )
        )!.direction;

      expect(direction(-10, "2026-12-26T12:00:00.000Z")).toContain("facing the Sun");
      expect(direction(-20, "2026-12-26T12:00:00.000Z")).toContain("to the side");
      // After the last known direction, that one stays
      expect(direction(20, "2027-01-01T12:00:00.000Z")).toContain("to the side");
      expect(direction(40, "2027-01-01T12:00:00.000Z")).toContain("facing the Sun");
    });

    it("describes passes of the saved week", () => {
      expect(describeSaved("2026 YR1").direction).toBe(
        "At its closest, it's on the side of Earth facing away from the Sun, above the plane of Earth's orbit."
      );
      expect(describeSaved("2026 MF2").direction).toBe(
        "At its closest, it's on the side of Earth facing the Sun, below the plane of Earth's orbit."
      );
    });
  });

  describe("shape", () => {
    const shapeTurning = (angle: number) =>
      describePath(
        week,
        passAlong([
          [0, 0, 0, KM_PER_LD, 10, 0, 0],
          [
            7 * DAY,
            KM_PER_LD,
            0,
            KM_PER_LD,
            10 * Math.cos(degrees(angle)),
            10 * Math.sin(degrees(angle)),
            0,
          ],
        ])
      )!.shape;

    it("is close to straight when it turns less than 5°", () => {
      expect(shapeTurning(0)).toBe("At true scale, its path is close to straight.");
      expect(shapeTurning(4.9)).toBe("At true scale, its path is close to straight.");
      expect(shapeTurning(5.1)).toBe(
        "At true scale, its path bends by about 5° over the week."
      );
    });

    it("says how much the path of the week's closest object bends", () => {
      expect(describeSaved("2026 YP").shape).toBe(
        "At true scale, its path bends by about 12° over the week."
      );
    });
  });

  describe("uncertainty", () => {
    const uncertainty = (maxUncertaintyKm: number | null, isUncertain = true) =>
      describePath(week, {
        ...straight([1, 0, 0]),
        path: { ...straight([1, 0, 0]).path!, maxUncertaintyKm, isUncertain },
      })!.uncertainty;

    it("isn't mentioned for a path that JPL knows well", () => {
      expect(uncertainty(100, false)).toBeNull();
    });

    it("says how close to the path the asteroid probably is", () => {
      // Rounded up, or it would promise more than JPL does
      expect(uncertainty(KM_PER_LD * 9.02)).toBe(
        "JPL's best estimate. The asteroid is probably within 9.1 LD of this path."
      );
      expect(uncertainty(5_000)).toContain("probably within 0.1 LD");
    });

    it("says when JPL gives none", () => {
      expect(uncertainty(null)).toBe("JPL gives no uncertainty for this path.");
    });
  });
});

describe("describeDistanceAt", () => {
  it("has no distance without a path", () => {
    const pass = passAlong([], { path: null });
    expect(describeDistanceAt(week, pass, Date.parse("2026-12-27"))).toBeNull();
  });

  it("follows the path, and is exactly the miss distance at the closest time", () => {
    // 3 LD to the side, passing on Dec 28 at 12:20 at 4 LD a day
    const pass = straight([3, -10.05556, 0], [0, 4, 0], {
      closestAt: "2026-12-28T12:20:00.000Z",
      missDistanceAu: { best: 0.0078, min: 0.007, max: 0.008 },
    });
    const at = (time: string) => describeDistanceAt(week, pass, Date.parse(time))!;

    // A day before, 4 LD along the path: √(3² + 4²)
    expect(at("2026-12-27T12:20:00Z").lunarDistances).toBeCloseTo(5, 3);
    // 5 LD of 384,400 km
    expect(at("2026-12-27T12:20:00Z").distanceAu).toBeCloseTo(0.012848, 5);
    expect(at("2026-12-28T12:20:00Z").distanceAu).toBe(0.0078);
    expect(at("2026-12-28T12:20:00Z").lunarDistances).toBeCloseTo(3.0355, 3);
  });
});
