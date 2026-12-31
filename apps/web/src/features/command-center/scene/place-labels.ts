import type { ScreenPoint, Size } from "./build-frame";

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

/** Whether all of a box is in the part of the scene that no panel covers */
export const isInside = ({ left, right, top, bottom }: Box, open: Size) =>
  left >= 0 && right <= open.width && top >= 0 && bottom <= open.height;

interface LabelledMarker extends ScreenPoint {
  /** `null` for no label */
  text: string | null;
  scale: number;
}

/**
 * Finds a place beside each marker, the first one first. Where there is little
 * room it covers `obstacles`, then `marks`, and other labels only as a last resort.
 * A marker that is out of view has no label.
 *
 * @param marks - The brackets and the circle around markers
 * @param open - The part of the scene that no panel covers
 */
export const placeLabels = (
  markers: LabelledMarker[],
  marks: Box[],
  obstacles: Box[],
  open: Size
): (Label | null)[] => {
  const placed: Box[] = [];

  return markers.map(({ text, x, y, scale }) => {
    if (text === null || !isInside(squareAround({ x, y }, 0), open)) return null;

    const halfWidth = halfWidthOf(text);
    const keepInside = (center: number) =>
      Math.max(
        halfWidth + EDGE_ROOM,
        Math.min(open.width - halfWidth - EDGE_ROOM, center)
      );
    const room = MARKER_ROOM * scale;
    const places: Label[] = [
      { text, x: keepInside(x), y: y + room + LABEL_SIZE },
      { text, x: keepInside(x), y: y - room },
      { text, x: x + room + halfWidth, y: y + LABEL_SIZE / 3 },
      { text, x: x - room - halfWidth, y: y + LABEL_SIZE / 3 },
    ].filter((place) => isInside(boxOf(place), open));
    const isFree = (boxes: Box[]) => (place: Label) =>
      !boxes.some((box) => isOverlapping(boxOf(place), box));

    const label =
      places.find(isFree([...placed, ...marks, ...obstacles])) ??
      places.find(isFree([...placed, ...marks])) ??
      places.find(isFree(placed)) ??
      places[0] ?? { text, x: keepInside(x), y: y - room };
    placed.push(boxOf(label));
    return label;
  });
};
