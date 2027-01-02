import { type Edges, MARGIN, type Size } from "./build-frame";
import { clamp } from "./clamp";
import type { Box } from "./place-labels";

/** From the scene's edge to the note and the buttons, for a marker there */
const MARKER_ROOM = 8;

/**
 * In a low scene, the strip with the scale note and the buttons would take most of
 * the height. The scene is round, so its lowest part can go between them. It moves
 * as little as it can from the middle.
 *
 * @param note - At the bottom left
 * @param buttons - At the bottom right
 * @returns What the scene stays clear of instead of the strip, or `null` when it
 * doesn't fit between them
 */
export const fitBetween = (
  { width, height }: Size,
  note: Box,
  buttons: Box
): Edges | null => {
  const middle = height / 2;
  const reach = middle - MARGIN + MARKER_ROOM;
  /** How far the scene reaches to the side, at the top of a corner */
  const besideOf = ({ top }: Box) =>
    Math.sqrt(Math.max(0, reach ** 2 - Math.max(0, top - middle) ** 2));

  const min = note.right + besideOf(note);
  const max = buttons.left - besideOf(buttons);
  if (min > max) return null;

  const offset = clamp(width / 2, min, max) - width / 2;
  return {
    left: Math.max(0, 2 * offset),
    right: Math.max(0, -2 * offset),
    bottom: 0,
  };
};
