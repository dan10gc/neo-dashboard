import { clamp } from "./clamp";

/** Where the viewer looks from. Earth is always in the center */
export interface Camera {
  /** Around Earth, in radians */
  yaw: number;
  /** Above the plane of Earth's orbit, in radians */
  pitch: number;
  zoom: number;
}

export const START_CAMERA: Camera = { yaw: 0.5, pitch: 0.5, zoom: 1 };

const RADIANS_PER_PIXEL = 0.006;
/** Just short of straight up or down */
const MAX_PITCH = 1.5;

/** How far the view can zoom, and how much one press of a button does */
export interface ZoomRange {
  min: number;
  max: number;
  step: number;
}

export const COMPRESSED_ZOOM: ZoomRange = { min: 0.6, max: 5, step: 1.3 };
/** Close enough to see a path bend, and the Moon's orbit beside a far one */
export const TRUE_SCALE_ZOOM: ZoomRange = { min: 0.6, max: 40, step: 1.6 };

export const clampPitch = (pitch: number) =>
  clamp(pitch, -MAX_PITCH, MAX_PITCH);

/** Turns and tilts by a drag in pixels. The near side follows the finger */
export const turn = (camera: Camera, dx: number, dy: number): Camera => ({
  ...camera,
  yaw: camera.yaw + dx * RADIANS_PER_PIXEL,
  pitch: clampPitch(camera.pitch + dy * RADIANS_PER_PIXEL),
});

export const zoom = (
  camera: Camera,
  factor: number,
  { min, max } = COMPRESSED_ZOOM
): Camera => ({ ...camera, zoom: clamp(camera.zoom * factor, min, max) });

/** What the view buttons do */
export type ViewMove =
  | "turn-left"
  | "turn-right"
  | "tilt-up"
  | "tilt-down"
  | "zoom-in"
  | "zoom-out"
  | "reset";

const TURN_STEP = Math.PI / 12;
const TILT_STEP = Math.PI / 18;

/** The camera after a view button. The near side goes where the button says */
export const moveCamera = (
  camera: Camera,
  move: ViewMove,
  range = COMPRESSED_ZOOM
): Camera => {
  const { yaw, pitch } = camera;
  switch (move) {
    case "turn-left":
      return { ...camera, yaw: yaw - TURN_STEP };
    case "turn-right":
      return { ...camera, yaw: yaw + TURN_STEP };
    case "tilt-up":
      return { ...camera, pitch: clampPitch(pitch - TILT_STEP) };
    case "tilt-down":
      return { ...camera, pitch: clampPitch(pitch + TILT_STEP) };
    case "zoom-in":
      return zoom(camera, range.step, range);
    case "zoom-out":
      return zoom(camera, 1 / range.step, range);
    case "reset": {
      const turns = Math.round((yaw - START_CAMERA.yaw) / (2 * Math.PI));
      // The short way round
      return { ...START_CAMERA, yaw: START_CAMERA.yaw + turns * 2 * Math.PI };
    }
  }
};
