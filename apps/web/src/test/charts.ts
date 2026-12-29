import { act, waitFor } from "@testing-library/react";
import { expect } from "vitest";

const nextFrame = () =>
  act(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  );

/** Finds a section's chart, which is drawn again once its width is known */
export const findChart = async (section: HTMLElement) => {
  const query = () => section.querySelector<HTMLElement>(".recharts-wrapper");
  await waitFor(() => expect(query()).not.toBeNull());

  let chart: HTMLElement | null = null;
  while (chart !== query()) {
    chart = query();
    await nextFrame();
    await nextFrame();
  }
  return chart!;
};

/** The labels along an axis */
export const axisTicks = (section: HTMLElement, axis: "xAxis" | "yAxis") => [
  ...section.querySelectorAll(
    `.recharts-${axis} .recharts-cartesian-axis-tick-value`
  ),
];

export const axisLabels = (section: HTMLElement, axis: "xAxis" | "yAxis") =>
  axisTicks(section, axis).map((tick) => tick.textContent);
