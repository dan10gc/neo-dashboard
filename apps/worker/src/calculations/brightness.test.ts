import { describe, expect, it } from "vitest";

import closeApproaches from "../../test/fixtures/jpl/jpl-cad-2026-12-26.json";
import jpl from "../../test/fixtures/jpl/jpl-horizons-magnitudes-2026-12-26.json";
import { commandFor, recordedPoints } from "../../test/recorded-paths.ts";

import { brightestMagnitude, brightestMinusH } from "./brightness.ts";

const sun = recordedPoints("10");
const hColumn = closeApproaches.fields.indexOf("h");

describe("brightestMagnitude", () => {
  // The six asteroids checked in #156 are among these
  it.each(Object.entries(jpl.magnitudes))(
    "is within 0.5 of JPL's for %s",
    (designation, magnitudes) => {
      const row = closeApproaches.data.find(([des]) => des === designation);
      const path = recordedPoints(commandFor(designation));

      const brightest = brightestMagnitude(
        Number(row?.[hColumn]),
        brightestMinusH(path, sun),
      );

      // A lower magnitude is brighter
      const difference = Math.abs(Number(brightest) - Math.min(...magnitudes));
      expect(difference).toBeLessThanOrEqual(0.5);
    },
  );

  it("is unknown without H", () => {
    expect(brightestMagnitude(null, -5)).toBeNull();
  });
});
