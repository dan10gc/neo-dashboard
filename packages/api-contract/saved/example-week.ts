import type { CloseApproaches } from "../src/index.ts";

import saved from "./close-approaches.json" with { type: "json" };

const DAY_MS = 24 * 60 * 60 * 1000;

const example = saved as unknown as CloseApproaches;

/**
 * The saved response, moved to the week of `now`. Local development and
 * previews use it instead of JPL. With its own dates, the week would be over.
 */
export function exampleWeek(now: Date): CloseApproaches {
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  const shiftMs = today - Date.parse(example.start);
  const shiftDay = (day: string) =>
    new Date(Date.parse(day) + shiftMs).toISOString().slice(0, 10);

  return {
    ...example,
    start: shiftDay(example.start),
    end: shiftDay(example.end),
    checkedAt: now.toISOString(),
    passes: example.passes.map((pass) => ({
      ...pass,
      closestAt: new Date(Date.parse(pass.closestAt) + shiftMs).toISOString(),
    })),
  };
}
