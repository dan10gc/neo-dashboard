import type { PathPoint } from "@neo-monitor/api-contract";
import { positionAt } from "@neo-monitor/orbit-math";

const MAX_ERROR_KM = 1;
const MAX_GAP_MINUTES = 24 * 60;

/** Far below the 1 km limit, and less than half the size of JPL's numbers */
const roundPoint = ([minute, x, y, z, vx, vy, vz]: PathPoint): PathPoint => [
  minute,
  Number(x.toFixed(1)),
  Number(y.toFixed(1)),
  Number(z.toFixed(1)),
  Number(vx.toFixed(6)),
  Number(vy.toFixed(6)),
  Number(vz.toFixed(6)),
];

/** Whether the curve from one point to another passes close to those between */
function curveFits(received: PathPoint[], from: number, to: number) {
  const curve = [roundPoint(received[from]), roundPoint(received[to])];
  for (let i = from + 1; i < to; i++) {
    const [minute, x, y, z] = received[i];
    const [cx, cy, cz] = positionAt(curve, minute);
    if (Math.hypot(cx - x, cy - y, cz - z) > MAX_ERROR_KM) return false;
  }
  return true;
}

/**
 * Drops the points that the page's curve doesn't need to stay within 1 km of
 * every point received. From each point kept, it goes on to the farthest one
 * that fits.
 */
export function thinPath(received: PathPoint[]): PathPoint[] {
  const kept = [roundPoint(received[0])];
  let from = 0;
  while (from < received.length - 1) {
    let to = received.length - 1;
    while (
      to > from + 1 &&
      (received[to][0] - received[from][0] > MAX_GAP_MINUTES ||
        !curveFits(received, from, to))
    ) {
      to--;
    }
    kept.push(roundPoint(received[to]));
    from = to;
  }
  return kept;
}
