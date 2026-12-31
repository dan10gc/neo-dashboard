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
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 5;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const clampPitch = (pitch: number) =>
  clamp(pitch, -MAX_PITCH, MAX_PITCH);

/** Turns and tilts by a drag in pixels. The near side follows the finger */
export const turn = (camera: Camera, dx: number, dy: number): Camera => ({
  ...camera,
  yaw: camera.yaw + dx * RADIANS_PER_PIXEL,
  pitch: clampPitch(camera.pitch + dy * RADIANS_PER_PIXEL),
});

export const zoom = (camera: Camera, factor: number): Camera => ({
  ...camera,
  zoom: clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM),
});
