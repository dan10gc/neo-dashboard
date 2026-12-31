import { type Body, type Frame, LABEL_SIZE, type ScreenPoint } from "./build-frame";

type Context = CanvasRenderingContext2D;

export const LABEL_FONT = `${LABEL_SIZE}px "IBM Plex Mono", ui-monospace, Menlo, monospace`;
const FULL_CIRCLE = 2 * Math.PI;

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
  for (const { kind, points } of frame.paths) {
    drawLine(ctx, points, {
      color: colors[kind],
      alpha: kind === "pha" ? 0.8 : 0.65,
    });
  }

  const bodies = [
    { depth: 0, draw: () => drawEarth(ctx, frame.earth, colors) },
    { depth: frame.moon.depth, draw: () => drawMoon(ctx, frame.moon, colors) },
    { depth: frame.sun.depth, draw: () => drawSun(ctx, frame.sun, colors) },
    ...frame.markers.map((marker) => ({
      depth: marker.depth,
      draw: () => drawMarker(ctx, marker, colors),
    })),
  ];
  // The nearest last, over the others
  bodies.sort((a, b) => a.depth - b.depth).forEach(({ draw }) => draw());

  for (const { label } of frame.rings) {
    if (label) drawLabel(ctx, label.text, label, colors.label, colors);
  }
};

const drawLine = (
  ctx: Context,
  points: ScreenPoint[],
  style: { color: string; alpha: number; dash?: number[] }
) => {
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.strokeStyle = style.color;
  ctx.globalAlpha = style.alpha;
  ctx.lineWidth = 1;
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

const drawMoon = (ctx: Context, moon: Body, colors: Colors) => {
  ctx.fillStyle = colors.foreground;
  fillCircle(ctx, moon, 4 * moon.scale);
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
  drawLabel(ctx, "Sun", { x: sun.x, y: sun.y + 22 }, colors.foreground, colors);
};

const drawMarker = (
  ctx: Context,
  marker: Frame["markers"][number],
  colors: Colors
) => {
  const { x, y, kind, scale, foot } = marker;
  drawLine(ctx, [foot, marker], { color: colors[kind], alpha: 0.18 });

  ctx.fillStyle = colors[kind];
  if (kind === "other") return fillCircle(ctx, marker, 3.5 * scale);

  const radius = 6.5 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fill();
};

/** Centered, with an outline so it can be read over the lines */
const drawLabel = (
  ctx: Context,
  text: string,
  { x, y }: ScreenPoint,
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
