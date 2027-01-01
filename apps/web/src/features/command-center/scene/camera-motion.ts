import { REDUCED_MOTION_QUERY } from "@/hooks/useMediaQuery";

import type { Edges, Layout, TracedScene } from "./build-frame";
import {
  COMPRESSED_ZOOM,
  type Camera,
  START_CAMERA,
  TRUE_SCALE_ZOOM,
  type ViewMove,
  moveCamera,
  turn,
  zoom,
} from "./camera";
import { faceAsteroid } from "./face-asteroid";
import { type Glide, glideAt } from "./glide";
import { createScaleChange } from "./scale-change";

/** Once around in 3 minutes */
const RADIANS_PER_MS = 0.000035;
/** After a pause between frames, such as in a hidden tab, it doesn't jump */
const MAX_STEP_MS = 100;

const isMotionReduced = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

interface Moment {
  scene: TracedScene;
  minute: number;
  layout: Layout;
}

/**
 * Everything that moves the camera: drags, the view buttons, the turn to an
 * asteroid, the automatic rotation, the way out from under a panel, and the
 * change to true scale and back. What stops what is decided here. It isn't React
 * state, so moving never renders.
 */
export const createCameraMotion = () => {
  let camera = START_CAMERA;
  let isRotating = !isMotionReduced();
  /** The asteroid to turn to in the next frame */
  let toFace: string | null = null;
  /** The yaw and pitch on their way. Rotation waits for them */
  let turning: Glide | null = null;
  /** Whether that turn is to an asteroid, and not from a button */
  let isFacing = false;
  let zooming: Glide | null = null;
  /** The covered left, right and bottom, on the way to the real ones */
  let centering: Glide | null = null;
  let lastTime: number | null = null;
  const scaleChange = createScaleChange();

  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());

  const startTime = () => (isMotionReduced() ? -Infinity : performance.now());
  const turnTo = (
    { yaw, pitch }: Camera,
    { start = startTime(), toAsteroid = false } = {}
  ) => {
    isFacing = toAsteroid;
    turning = { from: [camera.yaw, camera.pitch], to: [yaw, pitch], start };
  };
  const zoomTo = ({ zoom }: Pick<Camera, "zoom">, start = startTime()) => {
    zooming = { from: [camera.zoom], to: [zoom], start };
  };
  const getZoomRange = () =>
    scaleChange.isTrueScale() ? TRUE_SCALE_ZOOM : COMPRESSED_ZOOM;
  const setRotating = (value: boolean) => {
    isRotating = value;
    changed();
  };

  // The steps of `advance`

  const moveCenter = (
    { left, right, bottom }: Edges,
    now: number,
    start: number
  ) => {
    const to = [left, right, bottom];
    if (!centering || centering.to.some((value, i) => value !== to[i])) {
      const from = centering ? glideAt(centering, now).values : to;
      centering = { from, to, start };
    }
    return glideAt(centering, now);
  };

  const beginFacing = (
    designation: string,
    { scene, minute, layout }: Moment,
    start: number
  ) => {
    // At true scale, zooming in brings the asteroid to the middle
    const from = scaleChange.isTrueScale()
      ? { ...camera, zoom: START_CAMERA.zoom }
      : camera;
    const facing = faceAsteroid(scene, designation, minute, from, layout);
    toFace = null;
    turning = null;
    if (facing) turnTo(facing, { start, toAsteroid: true });
  };

  const turnOrRotate = (now: number, canRotate: boolean) => {
    if (turning) {
      const { values, isDone } = glideAt(turning, now);
      const [yaw, pitch] = values;
      camera = { ...camera, yaw, pitch };
      if (isDone) turning = null;
    } else if (canRotate && lastTime !== null) {
      const step = Math.min(now - lastTime, MAX_STEP_MS);
      camera = { ...camera, yaw: camera.yaw + step * RADIANS_PER_MS };
    }
    lastTime = canRotate ? now : null;
  };

  const moveZoom = (now: number) => {
    if (!zooming) return;
    const { values, isDone } = glideAt(zooming, now);
    camera = { ...camera, zoom: values[0] };
    if (isDone) zooming = null;
  };

  return {
    /** Calls back when there is something to draw, or rotation starts or stops */
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isRotating: () => isRotating,
    setRotating,

    /** By pixels */
    drag: (dx: number, dy: number) => {
      toFace = null;
      turning = null;
      camera = turn(camera, dx, dy);
      setRotating(false);
    },
    zoomBy: (factor: number) => {
      // Until it's back from true scale, it can be closer than it may zoom
      if (scaleChange.isReturning()) return;
      zooming = null;
      camera = zoom(camera, factor, getZoomRange());
      changed();
    },
    press: (move: ViewMove) => {
      // From where the last press is going, so a fast series adds up
      const [yaw, pitch] = turning?.to ?? [camera.yaw, camera.pitch];
      const [zoom] = zooming?.to ?? [camera.zoom];
      const target = moveCamera({ yaw, pitch, zoom }, move, getZoomRange());

      const isZoom = move === "zoom-in" || move === "zoom-out";
      const isReset = move === "reset";
      if (isZoom || isReset) zoomTo(target);
      if (!isZoom) {
        toFace = null;
        turnTo(target);
      }
      setRotating(isRotating && (isZoom || isReset));
    },
    /** Turns to an asteroid. `null` ends the turn to the last one */
    face: (designation: string | null) => {
      toFace = designation;
      if (designation) setRotating(false);
      else if (isFacing) turning = null;
    },

    /** Shows one asteroid at true scale. `null` returns to the compressed view */
    setTrueScale: (designation: string | null) => {
      scaleChange.set(designation);
      if (designation) setRotating(false);
      else changed();
    },

    /** Moves on to the time of the next frame */
    advance: (moment: Moment) => {
      const { controls, covered } = moment.layout;
      const now = performance.now();
      // The first frame has nothing to move from
      const start = centering ? startTime() : -Infinity;

      const centered = moveCenter(covered, now, start);
      const newZoom = scaleChange.begin(camera.zoom, now, start);
      if (newZoom !== null) zoomTo({ zoom: newZoom }, start);
      if (toFace) beginFacing(toFace, moment, start);

      // A sheet over the pause button holds the rotation until it closes
      const canRotate = isRotating && covered.bottom <= controls.bottom;
      turnOrRotate(now, canRotate);
      moveZoom(now);
      const scaled = scaleChange.at(now);

      const [left, right, bottom] = centered.values;
      return {
        camera,
        covered: { left, right, bottom },
        /** `null` in the compressed view. `share` is 1 once it has arrived */
        trueScale: scaled.view,
        isMoving:
          canRotate ||
          turning !== null ||
          zooming !== null ||
          scaled.isMoving ||
          !centered.isDone,
      };
    },
  };
};

export type CameraMotion = ReturnType<typeof createCameraMotion>;
