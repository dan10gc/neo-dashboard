import { DAY_MS } from "./time.ts";

const DAYS = 7;

export type TrackingWindow = {
  /** First UTC day, such as "2026-12-26" */
  start: string;
  /** Last UTC day, inclusive */
  end: string;
};

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The 7 UTC days starting with the day of `now` */
export function trackingWindow(now: Date): TrackingWindow {
  return {
    start: utcDay(now.getTime()),
    end: utcDay(now.getTime() + (DAYS - 1) * DAY_MS),
  };
}

/** Midnight UTC after the last day */
export const windowEnd = ({ end }: TrackingWindow) =>
  new Date(Date.parse(end) + DAY_MS);

export function isInWindow(time: Date, { start, end }: TrackingWindow) {
  const day = utcDay(time.getTime());
  return day >= start && day <= end;
}
