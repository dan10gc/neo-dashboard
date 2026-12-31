import { DOT_COUNT, LAND_STEPS } from "./land-dots";
import { type ScenePosition, toSceneAxes } from "./scale";

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Between Earth's equator and the plane of its orbit */
const TILT = toRadians(23.44);
/** Noon UTC on Jan 1, 2000, which Earth's rotation is counted from */
const EPOCH_MS = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 24 * 60 * 60 * 1000;
/** Each dot is this much further east than the one before */
const GOLDEN_ANGLE = 137.50776405;

/** In degrees, positive to the north and the east */
export interface Place {
  latitude: number;
  longitude: number;
}

/** From Earth's center to a place on it, with Earth's real tilt and rotation */
export const toEarthDirection = (
  { latitude, longitude }: Place,
  time: number
): ScenePosition => {
  // Greenwich sidereal time, in degrees
  const rotation = 280.4606 + (360.9856473 * (time - EPOCH_MS)) / DAY_MS;
  const east = toRadians((rotation + longitude) % 360);
  const north = toRadians(latitude);

  const x = Math.cos(north) * Math.cos(east);
  const y = Math.cos(north) * Math.sin(east);
  const z = Math.sin(north);
  // From the plane of the equator to the plane of Earth's orbit, as JPL's axes
  return toSceneAxes([
    x,
    y * Math.cos(TILT) + z * Math.sin(TILT),
    z * Math.cos(TILT) - y * Math.sin(TILT),
  ]);
};

const listLand = (): Place[] => {
  let dot = 0;
  return LAND_STEPS.split(" ").map((step) => {
    dot += parseInt(step, 36);
    return {
      latitude:
        (Math.asin(1 - (2 * (dot + 0.5)) / DOT_COUNT) * 180) / Math.PI,
      longitude: ((dot * GOLDEN_ANGLE) % 360) - 180,
    };
  });
};

/** The dots that draw the continents */
export const LAND = listLand();
