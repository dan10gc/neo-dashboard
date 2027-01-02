import { expect } from "vitest";
import type { Locator } from "vitest/browser";

import { act } from "@/test/events";

const nextFrame = () =>
  act(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  );

/** Finds a section's chart, which is drawn again once its width is known */
export const findChart = async (section: Locator) => {
  const query = () =>
    section.element().querySelector<HTMLElement>(".recharts-wrapper");
  await expect.poll(query).not.toBeNull();

  let chart: HTMLElement | null = null;
  while (chart !== query()) {
    chart = query();
    await nextFrame();
    await nextFrame();
  }
  return chart!;
};

/** The labels along an axis */
export const axisTicks = (section: Locator, axis: "xAxis" | "yAxis") => [
  ...section
    .element()
    .querySelectorAll(`.recharts-${axis} .recharts-cartesian-axis-tick-value`),
];

export const axisLabels = (section: Locator, axis: "xAxis" | "yAxis") =>
  axisTicks(section, axis).map((tick) => tick.textContent);
