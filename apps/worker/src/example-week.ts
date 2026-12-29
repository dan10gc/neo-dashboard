import type { CloseApproaches } from "@neo-monitor/close-approaches";
import saved from "@neo-monitor/close-approaches/saved";

import { trackingWindow } from "./calculations/tracking-window.ts";

const example = saved as CloseApproaches;

/**
 * The saved response, moved to the week of `now`. Local development and
 * previews use it instead of JPL. With its own dates, the week would be over.
 */
export function exampleWeek(now: Date): CloseApproaches {
  const window = trackingWindow(now);
  const shiftMs = Date.parse(window.start) - Date.parse(example.start);

  return {
    ...example,
    ...window,
    checkedAt: now.toISOString(),
    passes: example.passes.map((pass) => ({
      ...pass,
      closestAt: new Date(Date.parse(pass.closestAt) + shiftMs).toISOString(),
    })),
  };
}
