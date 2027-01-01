import type { CloseApproaches } from "@neo-monitor/api-contract";

import { countDays } from "@/lib/transformers";

export const HOUR_MS = 60 * 60_000;
export const DAY_MS = 24 * HOUR_MS;

/** As Unix timestamps in ms. The end is the midnight after the last day */
export interface TrackingWindow {
  start: number;
  end: number;
}

export const getTrackingWindow = (week: CloseApproaches): TrackingWindow => {
  const start = Date.parse(week.start);
  return { start, end: start + countDays(week) * DAY_MS };
};

/** The nearest time that is in the window */
export const clampToWindow = (time: number, { start, end }: TrackingWindow) =>
  Math.min(end, Math.max(start, time));
