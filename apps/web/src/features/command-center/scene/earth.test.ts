import { describe, expect, it } from "vitest";

import { sunDirectionAt } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { LAND, toEarthDirection } from "./earth";
import { type ScenePosition, toSceneAxes } from "./scale";

const START = Date.parse("2026-12-26");
const HOUR = 60;

const degreesBetween = (a: ScenePosition, b: ScenePosition) =>
  (Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180) / Math.PI;

describe("toEarthDirection", () => {
  it.each([
    { hour: 12, longitude: 0 },
    { hour: 0, longitude: 180 },
    { hour: 18, longitude: -90 },
  ])(
    "has the Sun overhead at $longitude° at $hour:00 UTC in late December",
    ({ hour, longitude }) => {
      const minute = hour * HOUR;
      const sun = toSceneAxes(sunDirectionAt(savedWeek.sun, minute));
      // The Sun is about 23.4° south just after the solstice
      const below = toEarthDirection(
        { latitude: -23.4, longitude },
        START + minute * 60_000
      );

      expect(degreesBetween(below, sun)).toBeLessThan(1);
    }
  );

  it("tilts the north pole by 23.4°", () => {
    const pole = toEarthDirection({ latitude: 90, longitude: 0 }, START);

    expect(degreesBetween(pole, [0, 1, 0])).toBeCloseTo(23.4, 1);
  });
});

describe("LAND", () => {
  const hasLandNear = (latitude: number, longitude: number) =>
    LAND.some(
      (dot) =>
        Math.abs(dot.latitude - latitude) < 4 &&
        Math.abs(dot.longitude - longitude) < 4
    );

  it("has the continents, and not the oceans", () => {
    expect(hasLandNear(40, -100)).toBe(true); // Kansas
    expect(hasLandNear(-10, -55)).toBe(true); // Brazil
    expect(hasLandNear(-25, 134)).toBe(true); // Australia
    expect(hasLandNear(60, 90)).toBe(true); // Siberia
    expect(hasLandNear(0, -140)).toBe(false); // Pacific
    expect(hasLandNear(30, -45)).toBe(false); // Atlantic
  });
});
