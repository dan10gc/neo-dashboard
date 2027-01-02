import type { ScreenPoint } from "./build-frame";
import { clamp } from "./clamp";

/** The labels' font size, and the width of its letters */
export const LABEL_SIZE = 12;
const LETTER_WIDTH = 7.2;
/** From the center of the closest asteroid to its brackets */
export const BRACKET_REACH = 14;
/** From the center of a marker to its label */
const MARKER_ROOM = BRACKET_REACH + 4;
/** From a label to the edge of the scene */
const EDGE_ROOM = 4;

/** Text centered on `x`, standing on `y` */
export interface Label extends ScreenPoint {
  text: string;
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const halfWidthOf = (text: string) => (text.length * LETTER_WIDTH) / 2 + 4;

export const boxOf = ({ text, x, y }: Label): Box => ({
  left: x - halfWidthOf(text),
  right: x + halfWidthOf(text),
  top: y - LABEL_SIZE - 1,
  bottom: y + 1,
});

export const isOverlapping = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Around a point, `reach` to each side */
export const squareAround = ({ x, y }: ScreenPoint, reach: number): Box => ({
  left: x - reach,
  right: x + reach,
  top: y - reach,
  bottom: y + reach,
});

/** Whether all of a box is in the part of the scene that nothing covers */
export const isInside = ({ left, right, top, bottom }: Box, open: Box) =>
  left >= open.left &&
  right <= open.right &&
  top >= open.top &&
  bottom <= open.bottom;

interface LabelledMarker extends ScreenPoint {
  /** `null` for no label */
  text: string | null;
  scale: number;
}

/**
 * Finds a place beside each marker, the first one first. Where there is little
 * room it covers `obstacles`, then `important`, and other labels only as a last resort.
 * A marker that is out of view has no label.
 *
 * @param important - Earth, and the brackets and circle around markers
 * @param open - The part of the scene that nothing covers
 * @param corners - In that part, but taken, so they count as other labels
 */
export const placeLabels = (
  markers: LabelledMarker[],
  important: Box[],
  obstacles: Box[],
  open: Box,
  corners: Box[] = []
): (Label | null)[] => {
  const placed = [...corners];

  return markers.map(({ text, x, y, scale }) => {
    if (text === null || !isInside(squareAround({ x, y }, 0), open)) return null;

    const halfWidth = halfWidthOf(text);
    const inset = halfWidth + EDGE_ROOM;
    const keepInside = (center: number) =>
      clamp(center, open.left + inset, open.right - inset);
    const room = MARKER_ROOM * scale;
    const [below, beside, above] = [
      y + room + LABEL_SIZE,
      y + LABEL_SIZE / 3,
      y - room,
    ];
    const places: Label[] = [
      { text, x: keepInside(x), y: below },
      { text, x: keepInside(x), y: above },
      { text, x: x + room + halfWidth, y: beside },
      { text, x: x - room - halfWidth, y: beside },
      // Starting or ending at the marker
      { text, x: keepInside(x + halfWidth), y: below },
      { text, x: keepInside(x - halfWidth), y: below },
      { text, x: keepInside(x + halfWidth), y: above },
      { text, x: keepInside(x - halfWidth), y: above },
    ].filter((place) => isInside(boxOf(place), open));
    const isFree = (boxes: Box[]) => (place: Label) =>
      !boxes.some((box) => isOverlapping(boxOf(place), box));

    const label =
      places.find(isFree([...placed, ...important, ...obstacles])) ??
      places.find(isFree([...placed, ...important])) ??
      places.find(isFree(placed)) ??
      places[0] ?? { text, x: keepInside(x), y: above };
    placed.push(boxOf(label));
    return label;
  });
};
