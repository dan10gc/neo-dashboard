import { START_CAMERA } from "./camera";
import { type Glide, glideAt } from "./glide";
import type { TrueScaleView } from "./pick-scene";

/**
 * The change to true scale and back. It says which zoom goes with it, and leaves
 * moving the camera to `camera-motion.ts`. Times are as `performance.now()`.
 */
export const createScaleChange = () => {
  /** What was asked for last. `null` is the compressed view */
  let next: string | null = null;
  /** On the way back, the last one is still shown. It goes from 0 to 1, at true scale */
  let shown: { designation: string; glide: Glide } | null = null;
  /** To return to from true scale */
  let compressedZoom = START_CAMERA.zoom;

  return {
    /** Takes effect with the next `begin` */
    set: (designation: string | null) => {
      next = designation;
    },
    /** Whether true scale was asked for, also before it arrives */
    isTrueScale: () => next !== null,
    isReturning: () => shown !== null && next === null,

    /**
     * Starts what was asked for.
     *
     * @param zoom - The camera's zoom now
     * @param start - As that of a `Glide`
     * @returns The zoom to go to, or `null` when nothing starts
     */
    begin: (zoom: number, now: number, start: number): number | null => {
      const isGoingBack = shown?.glide.to[0] === 0;
      if (next === null) {
        if (!shown || isGoingBack) return null;
        const from = glideAt(shown.glide, now).values;
        shown = { ...shown, glide: { from, to: [0], start } };
        return compressedZoom;
      }

      const isSame = shown?.designation === next;
      if (isSame && !isGoingBack) return null;
      if (!shown) compressedZoom = zoom;
      const from = shown && isSame ? glideAt(shown.glide, now).values : [0];
      shown = { designation: next, glide: { from, to: [1], start } };
      // Everything is in frame at first
      return START_CAMERA.zoom;
    },

    /** Where it is. `view` is `null` in the compressed view, and its share is 1 once it has arrived */
    at: (now: number): { view: TrueScaleView | null; isMoving: boolean } => {
      if (!shown) return { view: null, isMoving: false };

      const { designation, glide } = shown;
      const { values, isDone } = glideAt(glide, now);
      const [share] = values;
      if (isDone && share === 0) {
        shown = null;
        return { view: null, isMoving: false };
      }
      return { view: { designation, share }, isMoving: !isDone };
    },
  };
};
