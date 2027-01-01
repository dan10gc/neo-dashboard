import type { Position } from "@neo-monitor/orbit-math";

import { KM_PER_LD } from "@/lib/units";

/** Where the scene ends, in LD. Its distance from Earth is 1 in the scene */
const EDGE_LD = 90;

/**
 * x, y and z in the scene, from Earth's center. The plane of Earth's orbit is
 * flat, with y pointing up to its north.
 */
export type ScenePosition = [number, number, number];

/** JPL's z points north, and the scene's y does */
export const toSceneAxes = ([x, y, z]: Readonly<Position>): ScenePosition => [
  x,
  z,
  -y,
];

/**
 * The compressed scale: a distance from Earth in LD, as a distance in the scene.
 * See docs/adr/0007.
 */
export const compress = (lunarDistances: number) =>
  Math.log2(1 + lunarDistances) / Math.log2(1 + EDGE_LD);

/** A distance from Earth in LD, as a distance in the scene */
export type Scale = (lunarDistances: number) => number;

/**
 * The scale on the way from compressed to true. Both keep the direction from
 * Earth, so only the distance changes.
 *
 * @param reach - What is 1 in the scene at true scale, in LD
 * @param share - From 0, compressed, to 1, true
 */
export const mixScales =
  (reach: number, share: number): Scale =>
  (lunarDistances) =>
    compress(lunarDistances) * (1 - share) + (lunarDistances / reach) * share;

/**
 * Where a position in km is in the scene. Calculate the position first: a point
 * between two scaled points isn't on the path.
 */
export const toScenePosition = (
  positionKm: Readonly<Position>,
  scale: Scale = compress
): ScenePosition => {
  const km = Math.hypot(...positionKm);
  if (km === 0) return [0, 0, 0];

  const factor = scale(km / KM_PER_LD) / km;
  const [x, y, z] = toSceneAxes(positionKm);
  return [x * factor, y * factor, z * factor];
};
