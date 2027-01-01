import type { Frame, Marker, ScreenPoint } from "./build-frame";

/** How far a tap can be from an asteroid, in CSS pixels */
const TAP_DISTANCE = 24;

/** The asteroids that a tap could mean, with the nearest first */
export const findMarkersNear = (
  { markers, earth }: Frame,
  point: ScreenPoint
): Marker[] => {
  const distanceTo = ({ x, y }: ScreenPoint, from = point) =>
    Math.hypot(x - from.x, y - from.y);
  const isHidden = (marker: Marker) =>
    marker.order < earth.depth && distanceTo(marker, earth) < earth.radius;

  return markers
    .filter((marker) => distanceTo(marker) <= TAP_DISTANCE && !isHidden(marker))
    .sort((a, b) => distanceTo(a) - distanceTo(b));
};
