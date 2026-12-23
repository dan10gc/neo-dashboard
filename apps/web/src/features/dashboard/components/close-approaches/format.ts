import { DATE_WITH_WEEKDAY, formatCountdown, formatUtcDate } from "@/lib/dates";

/** e.g. "Wed, Dec 23" */
export const formatPassDate = (time: number) =>
  formatUtcDate(time, DATE_WITH_WEEKDAY);

export const formatPassStatus = (time: number, now: number) =>
  time > now ? formatCountdown(time - now) : "passed";

export const formatSpeed = (kmPerSecond: number) =>
  `${kmPerSecond.toFixed(1)} km/s`;
