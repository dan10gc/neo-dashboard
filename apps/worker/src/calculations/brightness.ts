import type { PathPoint } from "@neo-monitor/api-contract";
import { type Position, positionAt } from "@neo-monitor/orbit-math";

import { KM_PER_AU } from "./units.ts";

/** How much an asteroid brightens near full phase. The standard assumed value */
const G = 0.15;

/**
 * Apparent magnitude from the standard H-G formula. `asteroid` and `sun` are
 * positions in km from Earth's center.
 */
function apparentMagnitude(h: number, asteroid: Position, sun: Position) {
  const fromSun = asteroid.map((value, axis) => value - sun[axis]);
  const earthKm = Math.hypot(...asteroid);
  const sunKm = Math.hypot(...fromSun);

  // The angle between the Sun and Earth, seen from the asteroid
  const dot = asteroid.reduce((sum, value, i) => sum + value * fromSun[i], 0);
  const cosine = Math.min(1, Math.max(-1, dot / (earthKm * sunKm)));
  const tanHalfPhase = Math.tan(Math.acos(cosine) / 2);
  const phase1 = Math.exp(-3.33 * tanHalfPhase ** 0.63);
  const phase2 = Math.exp(-1.87 * tanHalfPhase ** 1.22);

  return (
    h +
    5 * Math.log10((earthKm / KM_PER_AU) * (sunKm / KM_PER_AU)) -
    2.5 * Math.log10((1 - G) * phase1 + G * phase2)
  );
}

/**
 * The brightest an asteroid gets at any point of its path. The lowest
 * magnitude is the brightest. `null` when JPL gives no H.
 */
export function brightestMagnitude(
  h: number | null,
  path: PathPoint[],
  sun: PathPoint[],
): number | null {
  if (h === null) return null;
  const magnitudes = path.map(([minute, x, y, z]) =>
    apparentMagnitude(h, [x, y, z], positionAt(sun, minute)),
  );
  return Number(Math.min(...magnitudes).toFixed(2));
}
