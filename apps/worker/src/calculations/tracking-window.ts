const DAY_MS = 24 * 60 * 60 * 1000;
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

export function isInWindow(time: Date, { start, end }: TrackingWindow) {
  const day = utcDay(time.getTime());
  return day >= start && day <= end;
}
