import { REDUCED_MOTION_QUERY } from "@/hooks/useMediaQuery";

import type { Layout, TracedScene } from "./build-frame";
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
import type { TrueScaleView } from "./pick-scene";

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
  /** The asteroid at true scale, and the one in the next frame */
  let trueScale: string | null = null;
  let nextTrueScale: string | null = null;
  /** From 0, compressed, to 1, true. `null` in the compressed view */
  let scaling: Glide | null = null;
  /** To return to from true scale */
  let compressedZoom = START_CAMERA.zoom;
  let lastTime: number | null = null;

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
    nextTrueScale ? TRUE_SCALE_ZOOM : COMPRESSED_ZOOM;
  const setRotating = (value: boolean) => {
    isRotating = value;
    changed();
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
      if (scaling && !nextTrueScale) return;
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
      nextTrueScale = designation;
      if (designation) setRotating(false);
      else changed();
    },

    /** Moves on to the time of the next frame */
    advance: ({ scene, minute, layout }: Moment) => {
      const { controls, covered } = layout;
      const now = performance.now();
      // The first frame has nothing to move from
      const start = !centering ? -Infinity : startTime();

      const target = [covered.left, covered.right, covered.bottom];
      if (!centering || centering.to.some((value, i) => value !== target[i])) {
        const from = centering ? glideAt(centering, now).values : target;
        centering = { from, to: target, start };
      }
      const isReturning = scaling?.to[0] === 0;
      if (nextTrueScale && (nextTrueScale !== trueScale || isReturning)) {
        if (!scaling) compressedZoom = camera.zoom;
        // Everything is in frame at first
        zoomTo(START_CAMERA, start);
        const from =
          scaling && nextTrueScale === trueScale
            ? glideAt(scaling, now).values
            : [0];
        scaling = { from, to: [1], start };
      } else if (!nextTrueScale && scaling && !isReturning) {
        zoomTo({ zoom: compressedZoom }, start);
        scaling = { from: glideAt(scaling, now).values, to: [0], start };
      }
      // On the way back, the last one is still shown
      trueScale = nextTrueScale ?? trueScale;

      if (toFace) {
        const facing = faceAsteroid(
          scene,
          toFace,
          minute,
          // At true scale, zooming in brings the asteroid to the middle
          nextTrueScale ? { ...camera, zoom: START_CAMERA.zoom } : camera,
          layout
        );
        toFace = null;
        turning = null;
        if (facing) turnTo(facing, { start, toAsteroid: true });
      }

      // A sheet over the pause button holds the rotation until it closes
      const canRotate = isRotating && covered.bottom <= controls.bottom;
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

      if (zooming) {
        const { values, isDone } = glideAt(zooming, now);
        camera = { ...camera, zoom: values[0] };
        if (isDone) zooming = null;
      }

      const scaled = scaling && glideAt(scaling, now);
      if (scaled?.isDone && scaled.values[0] === 0) {
        scaling = null;
        trueScale = null;
      }

      const view: TrueScaleView | null =
        scaled && trueScale !== null
          ? { designation: trueScale, share: scaled.values[0] }
          : null;

      const centered = glideAt(centering, now);
      const [left, right, bottom] = centered.values;
      return {
        camera,
        covered: { left, right, bottom },
        /** `null` in the compressed view. `share` is 1 once it has arrived */
        trueScale: view,
        isMoving:
          canRotate ||
          turning !== null ||
          zooming !== null ||
          scaled?.isDone === false ||
          !centered.isDone,
      };
    },
  };
};

export type CameraMotion = ReturnType<typeof createCameraMotion>;
