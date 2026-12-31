import type { PathPoint } from "@neo-monitor/api-contract";

/** x, y and z in km, from Earth's center */
export type Position = [number, number, number];

/**
 * Where an object is at a given minute, on a cubic Hermite curve through the
 * position and velocity of the points on either side. Outside the path's
 * times, it stays at the nearest end.
 *
 * The Worker drops points that this curve doesn't need, so draw paths with it
 * and nothing else.
 */
export function positionAt(
  points: readonly PathPoint[],
  minute: number,
): Position {
  if (points.length === 0) throw new Error("The path has no points");

  // The first point after `minute`
  let low = 0;
  let high = points.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (points[middle][0] > minute) high = middle;
    else low = middle + 1;
  }
  const from = points[Math.max(low - 1, 0)];
  const to = points[Math.min(low, points.length - 1)];
  const [startMinute, x0, y0, z0, vx0, vy0, vz0] = from;
  const [endMinute, x1, y1, z1, vx1, vy1, vz1] = to;
  if (from === to) return [x0, y0, z0];

  const seconds = (endMinute - startMinute) * 60;
  const t = (minute - startMinute) / (endMinute - startMinute);
  const t2 = t * t;
  const t3 = t2 * t;
  const curve = (p0: number, v0: number, p1: number, v1: number) =>
    (2 * t3 - 3 * t2 + 1) * p0 +
    (t3 - 2 * t2 + t) * seconds * v0 +
    (3 * t2 - 2 * t3) * p1 +
    (t3 - t2) * seconds * v1;

  return [
    curve(x0, vx0, x1, vx1),
    curve(y0, vy0, y1, vy1),
    curve(z0, vz0, z1, vz1),
  ];
}
