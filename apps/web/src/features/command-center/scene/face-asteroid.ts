import { positionAt } from "@neo-monitor/orbit-math";

import {
  type Edges,
  type Size,
  type TracedScene,
  VIEW_DISTANCE,
  getOpenPart,
  getRadius,
} from "./build-frame";
import { type Camera, clampPitch } from "./camera";
import { clamp } from "./clamp";
import { toScenePosition } from "./scale";

/**
 * Between the viewer's direction and the asteroid's, in radians. From straight
 * ahead the asteroid would be in front of Earth, and its distance couldn't be seen.
 */
const SIDE_ANGLE = (35 * Math.PI) / 180;
/** From the asteroid to the edge of the open part, for its marks and label */
const ROOM = 48;

/**
 * Turns to an asteroid, so that it's on the near side of Earth and a little
 * beside it. It turns and tilts as little as it can, and never zooms.
 *
 * @returns `null` when the scene doesn't have the asteroid
 */
export const faceAsteroid = (
  { asteroids }: TracedScene,
  designation: string,
  minute: number,
  camera: Camera,
  size: Size,
  controls: Edges,
  covered: Edges
): Camera | null => {
  const asteroid = asteroids.find((a) => a.designation === designation);
  if (!asteroid) return null;

  const [x, y, z] = toScenePosition(positionAt(asteroid.points, minute));
  const distance = Math.hypot(x, y, z);
  const height = Math.asin(y / distance);

  // Zoomed in, it's further ahead, or it would be outside the scene
  const open = getOpenPart(size, covered);
  const reach = Math.max(0, Math.min(open.right - open.left, open.bottom) / 2 - ROOM);
  const largestScale = VIEW_DISTANCE / (VIEW_DISTANCE - distance);
  const pixels = distance * largestScale * getRadius(size, controls) * camera.zoom;
  const angle = Math.min(SIDE_ANGLE, Math.asin(Math.min(1, reach / pixels)));

  const pitch = clampPitch(clamp(camera.pitch, height - angle, height + angle));
  // The turn that leaves exactly `angle`, after the tilt has done its part
  const aside = Math.acos(
    clamp(
      (Math.cos(angle) - Math.sin(height) * Math.sin(pitch)) /
        Math.max(1e-6, Math.cos(height) * Math.cos(pitch)),
      -1,
      1
    )
  );
  const ahead = -Math.atan2(x, z);
  const turns = [ahead - aside, ahead + aside].map((yaw) =>
    // The short way round
    Math.atan2(Math.sin(yaw - camera.yaw), Math.cos(yaw - camera.yaw))
  );
  const turn = turns.reduce((a, b) => (Math.abs(a) <= Math.abs(b) ? a : b));

  return { ...camera, yaw: camera.yaw + turn, pitch };
};
