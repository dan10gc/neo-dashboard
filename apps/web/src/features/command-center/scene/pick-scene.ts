import { type TracedScene, traceTrueScale } from "./build-frame";

/** One asteroid at true scale, or on the way there or back */
export interface TrueScaleView {
  designation: string;
  /** From 0, compressed, to 1, true */
  share: number;
}

/**
 * Chooses between the compressed scene and one asteroid at true scale. It keeps
 * the last one that has arrived, as tracing it for every frame is slow.
 */
export const createScenePicker = () => {
  let arrived: { designation: string; scene: TracedScene } | null = null;

  return (
    compressed: TracedScene,
    trueScale: TrueScaleView | null
  ): TracedScene => {
    if (!trueScale) return compressed;
    const { content } = compressed;
    const { designation, share } = trueScale;
    const isArrived = share === 1;
    if (
      isArrived &&
      arrived?.designation === designation &&
      arrived.scene.content === content
    ) {
      return arrived.scene;
    }

    const scene = traceTrueScale(content, designation, share);
    if (scene && isArrived) arrived = { designation, scene };
    // New data can take its path away
    return scene ?? compressed;
  };
};
