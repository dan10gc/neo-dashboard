import type { Body, Frame, Marker, ScreenPoint } from "./build-frame";
import { BRACKET_REACH, LABEL_SIZE, type Label } from "./place-labels";

type Context = CanvasRenderingContext2D;

export const LABEL_FONT = `${LABEL_SIZE}px "IBM Plex Mono", ui-monospace, Menlo, monospace`;
const FULL_CIRCLE = 2 * Math.PI;

/** Half as strong, as the asteroid may not be there */
const UNCERTAIN = 0.5;
const FAR_OUT = 0.6;
/** From an asteroid to its white marks. The circle fits inside the brackets */
const CIRCLE_RADIUS = 11;
const BRACKET_LENGTH = 6;

/** The theme's colors. docs/design/DECISIONS.md says what the scene uses them for */
const readColors = (canvas: HTMLCanvasElement) => {
  const style = getComputedStyle(canvas);
  const read = (name: string) => style.getPropertyValue(`--${name}`).trim();
  return {
    background: read("background"),
    foreground: read("foreground"),
    label: read("subtle"),
    line: read("bracket"),
    ocean: read("border"),
    moonRing: read("muted-foreground"),
    pha: read("pha"),
    other: read("other"),
  };
};
type Colors = ReturnType<typeof readColors>;

/** Draws one frame. Sizes are in CSS pixels, whatever the canvas's own scale */
export const drawFrame = (ctx: Context, frame: Frame) => {
  const colors = readColors(ctx.canvas);
  ctx.clearRect(0, 0, frame.size.width, frame.size.height);

  for (const { lunarDistances, points } of frame.rings) {
    // The Moon's ring stands out, as the others are multiples of it
    const isMoons = lunarDistances === 1;
    drawLine(ctx, points, {
      color: isMoons ? colors.moonRing : colors.line,
      alpha: isMoons ? 0.45 : 0.6,
      dash: isMoons ? [] : [2, 5],
    });
  }
  drawLine(ctx, frame.moonPath, { color: colors.foreground, alpha: 0.7 });
  for (const { kind, isSelected, isUncertain, points } of frame.paths) {
    const strength = isSelected ? 1 : kind === "pha" ? 0.8 : 0.65;
    drawLine(ctx, points, {
      color: colors[kind],
      alpha: strength * (isUncertain ? UNCERTAIN : 1),
      width: isSelected ? 2.5 : 1,
    });
  }

  const bodies = [
    { order: frame.earth.depth, draw: () => drawEarth(ctx, frame.earth, colors) },
    { order: frame.moon.depth, draw: () => drawMoon(ctx, frame.moon, colors) },
    { order: frame.sun.depth, draw: () => drawSun(ctx, frame.sun, colors) },
    ...frame.markers.map((marker) => ({
      order: marker.order,
      draw: () => drawMarker(ctx, marker, colors),
    })),
  ];
  // The nearest last, over the others. Those with the same order keep it
  bodies.sort((a, b) => a.order - b.order).forEach(({ draw }) => draw());

  for (const { label } of frame.rings) {
    if (label) drawLabel(ctx, label, colors.label, colors);
  }
  const { label: earthLabel } = frame.earth;
  if (earthLabel) drawLabel(ctx, earthLabel, colors.foreground, colors);
  drawLabel(ctx, frame.sun.label, colors.foreground, colors);
  for (const { label, kind, isClosest, isSelected } of frame.markers) {
    if (!label) continue;
    const isWhite = isClosest || isSelected;
    drawLabel(ctx, label, isWhite ? colors.foreground : colors[kind], colors);
  }
};

const drawLine = (
  ctx: Context,
  points: ScreenPoint[],
  style: { color: string; alpha: number; width?: number; dash?: number[] }
) => {
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.strokeStyle = style.color;
  ctx.globalAlpha = style.alpha;
  ctx.lineWidth = style.width ?? 1;
  ctx.setLineDash(style.dash ?? []);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
};

const fillCircle = (ctx: Context, { x, y }: ScreenPoint, radius: number) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, FULL_CIRCLE);
  ctx.fill();
};

const drawEarth = (ctx: Context, earth: Frame["earth"], colors: Colors) => {
  ctx.fillStyle = colors.ocean;
  fillCircle(ctx, earth, earth.radius);
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  ctx.stroke();

  const dotSize = Math.max(1, earth.radius / 20);
  ctx.fillStyle = colors.foreground;
  for (const { x, y, depth, light } of earth.dots) {
    // Fainter towards the rim, and at night
    ctx.globalAlpha = (0.3 + 0.7 * depth) * (0.3 + 0.7 * Math.min(1, light * 3));
    ctx.fillRect(x - dotSize / 2, y - dotSize / 2, dotSize, dotSize);
  }
  ctx.globalAlpha = 1;
};

const drawMoon = (ctx: Context, moon: Frame["moon"], colors: Colors) => {
  ctx.fillStyle = colors.foreground;
  fillCircle(ctx, moon, moon.radius * moon.scale);
};

const drawSun = (ctx: Context, sun: Body, colors: Colors) => {
  const radius = 4;
  ctx.fillStyle = colors.foreground;
  fillCircle(ctx, sun, radius);
  ctx.beginPath();
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray / 8) * FULL_CIRCLE;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    ctx.moveTo(sun.x + x * (radius + 2), sun.y + y * (radius + 2));
    ctx.lineTo(sun.x + x * (radius + 5), sun.y + y * (radius + 5));
  }
  ctx.strokeStyle = colors.foreground;
  ctx.lineWidth = 1.5;
  ctx.stroke();
};

const drawMarker = (ctx: Context, marker: Marker, colors: Colors) => {
  const { x, y, kind, scale, foot, isUncertain, isFarOut } = marker;
  const strength = isUncertain ? UNCERTAIN : isFarOut ? FAR_OUT : 1;
  if (foot) {
    drawLine(ctx, [foot, marker], {
      color: colors[kind],
      alpha: 0.18 * strength,
    });
  }

  ctx.fillStyle = colors[kind];
  ctx.globalAlpha = strength;
  if (kind === "other") {
    fillCircle(ctx, marker, (isFarOut ? 2.5 : 3.5) * scale);
  } else {
    const radius = 6.5 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = colors.foreground;
  ctx.lineWidth = 1.5;
  if (marker.isSelected) {
    ctx.beginPath();
    ctx.arc(x, y, CIRCLE_RADIUS * scale, 0, FULL_CIRCLE);
    ctx.stroke();
  }
  if (marker.isClosest) drawBrackets(ctx, marker);
};

/** The four corners of a square around a marker */
const drawBrackets = (ctx: Context, { x, y, scale }: Body) => {
  const reach = BRACKET_REACH * scale;
  const inner = reach - BRACKET_LENGTH * scale;
  ctx.beginPath();
  for (const [right, down] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.moveTo(x + right * inner, y + down * reach);
    ctx.lineTo(x + right * reach, y + down * reach);
    ctx.lineTo(x + right * reach, y + down * inner);
  }
  ctx.stroke();
};

/** With an outline, so it can be read over the lines */
const drawLabel = (
  ctx: Context,
  { text, x, y }: Label,
  color: string,
  { background }: Colors
) => {
  ctx.font = LABEL_FONT;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = background;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
};
