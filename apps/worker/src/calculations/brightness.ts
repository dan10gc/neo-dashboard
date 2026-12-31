import type { PathPoint } from "@neo-monitor/api-contract";
import { type Position, positionAt } from "@neo-monitor/orbit-math";

import { KM_PER_AU } from "./units.ts";

/** How much an asteroid brightens near full phase. The standard assumed value */
const G = 0.15;

/**
 * Apparent magnitude minus H, from the standard H-G formula. `asteroid` and
 * `sun` are positions in km from Earth's center.
 */
function magnitudeMinusH(asteroid: Position, sun: Position) {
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
    5 * Math.log10((earthKm / KM_PER_AU) * (sunKm / KM_PER_AU)) -
    2.5 * Math.log10((1 - G) * phase1 + G * phase2)
  );
}

/**
 * The brightest an asteroid gets at any point of its path, minus H. The lowest
 * magnitude is the brightest. It depends only on the path, not on H.
 */
export const brightestMinusH = (path: PathPoint[], sun: PathPoint[]): number =>
  Math.min(
    ...path.map(([minute, x, y, z]) =>
      magnitudeMinusH([x, y, z], positionAt(sun, minute)),
    ),
  );

/** `null` when JPL gives no H */
export const brightestMagnitude = (h: number | null, minusH: number) =>
  h === null ? null : Number((h + minusH).toFixed(2));
