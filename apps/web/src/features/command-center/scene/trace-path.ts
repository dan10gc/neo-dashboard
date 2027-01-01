import type { PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";

import { type Scale, type ScenePosition, toScenePosition } from "./scale";

const HOUR = 60;
/** How far a line may be from the path. Less than a pixel until it's zoomed in */
const TOLERANCE = 0.0005;

/**
 * The points to draw a path through, in the scene. There is one for every hour,
 * and more where the path bends quickly, which it does near Earth.
 *
 * @param minutes - The length of the tracking window
 * @param maxZoom - How much closer than the compressed view it can be seen
 */
export const tracePath = (
  points: readonly PathPoint[],
  minutes: number,
  scale?: Scale,
  maxZoom = 1
): ScenePosition[] => {
  const at = (minute: number) =>
    toScenePosition(positionAt(points, minute), scale);

  const between = (
    from: number,
    start: ScenePosition,
    to: number,
    end: ScenePosition
  ): ScenePosition[] => {
    const middle = (from + to) / 2;
    const position = at(middle);
    const gap = Math.hypot(
      ...position.map((value, axis) => value - (start[axis] + end[axis]) / 2)
    );
    if (gap <= TOLERANCE / maxZoom || to - from <= 1) return [];
    return [
      ...between(from, start, middle, position),
      position,
      ...between(middle, position, to, end),
    ];
  };

  const path = [at(0)];
  for (let minute = HOUR; minute <= minutes; minute += HOUR) {
    const start = path.at(-1)!;
    const end = at(minute);
    path.push(...between(minute - HOUR, start, minute, end), end);
  }
  return path;
};
