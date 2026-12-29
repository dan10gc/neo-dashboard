import { expect, it } from "vitest";

import { asteroidSize } from "./size.ts";

it("is the measured diameter when JPL has one, even with H", () => {
  expect(asteroidSize(0.551, 20.3)).toEqual({ kind: "measured", meters: 551 });
});

// From the data coverage research (#145), to the precision it gives
it.each([
  { name: "2026 YP", h: 29.404, min: 3.5, max: 7.8, within: 0.05 },
  { name: "2026 VX3", h: 21.53, min: 131, max: 294, within: 0.5 },
  { name: "393569", h: 20.3, min: 230, max: 520, within: 5 },
])("is a range from H for $name", ({ h, min, max, within }) => {
  const size = asteroidSize(null, h);

  if (size?.kind !== "estimated") throw new Error("Expected an estimate");
  expect(Math.abs(size.minMeters - min)).toBeLessThanOrEqual(within);
  expect(Math.abs(size.maxMeters - max)).toBeLessThanOrEqual(within);
});

it("is unknown with neither", () => {
  expect(asteroidSize(null, null)).toBeNull();
});
