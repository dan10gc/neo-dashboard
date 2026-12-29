import type { Size } from "@neo-monitor/close-approaches";

/** Lighter surfaces reflect more, so the same brightness means a smaller asteroid */
const LIGHTEST_ALBEDO = 0.25;
const DARKEST_ALBEDO = 0.05;

const roundToTenth = (meters: number) => Math.round(meters * 10) / 10;

const metersFromH = (h: number, albedo: number) =>
  roundToTenth((1_329_000 / Math.sqrt(albedo)) * 10 ** (-h / 5));

/** Measured when JPL has a diameter, otherwise a range from H, otherwise unknown */
export function asteroidSize(
  diameterKm: number | null,
  h: number | null,
): Size | null {
  if (diameterKm !== null) {
    return { kind: "measured", meters: roundToTenth(diameterKm * 1000) };
  }
  if (h === null) return null;
  return {
    kind: "estimated",
    minMeters: metersFromH(h, LIGHTEST_ALBEDO),
    maxMeters: metersFromH(h, DARKEST_ALBEDO),
  };
}
