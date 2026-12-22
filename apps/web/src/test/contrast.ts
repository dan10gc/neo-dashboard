type Rgb = [number, number, number];

const canvas = document.createElement("canvas");
canvas.width = canvas.height = 1;
const context = canvas.getContext("2d", { willReadFrequently: true })!;

/** Paints CSS colours over each other, as the browser does, and reads the result. */
const paint = (...colors: string[]): Rgb => {
  for (const color of ["#fff", ...colors]) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
};

/** Relative luminance, from WCAG 2.2 */
const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

const backgroundsBehind = (element: Element): string[] => {
  const color = getComputedStyle(element).backgroundColor;
  return element.parentElement
    ? [...backgroundsBehind(element.parentElement), color]
    : [color];
};

/**
 * Lists the visible text on the page with a contrast below 4.5:1. It doesn't
 * see background images or opacity.
 */
export const findLowContrastText = (): string[] => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found: string[] = [];

  while (walker.nextNode()) {
    const text = walker.currentNode.textContent?.trim();
    const element = walker.currentNode.parentElement;
    if (!text || !element?.checkVisibility()) continue;
    // Skeletons hold invisible text to get their size
    if (element.closest("style, script, [data-slot=skeleton]")) continue;

    const { color, fill } = getComputedStyle(element);
    const backgrounds = backgroundsBehind(element);
    const textColor = element.closest("svg") ? fill : color;
    const ratio = contrast(paint(...backgrounds), paint(...backgrounds, textColor));
    if (ratio < 4.5) found.push(`${text} (${ratio.toFixed(2)}:1)`);
  }
  return found;
};
