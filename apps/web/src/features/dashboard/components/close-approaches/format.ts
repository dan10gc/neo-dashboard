import { formatCountdown, formatUtcDate } from "@/lib/dates";

/** e.g. "Wed, Dec 23" */
export const formatPassDate = (time: number) =>
  formatUtcDate(time, { weekday: "short", month: "short", day: "numeric" });

export const formatPassStatus = (time: number, now: number) =>
  time > now ? formatCountdown(time - now) : "passed";

export const formatSpeed = (kmPerSecond: number) =>
  `${kmPerSecond.toFixed(1)} km/s`;
