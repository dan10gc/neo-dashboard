type DateOptions = Omit<Intl.DateTimeFormatOptions, "timeZone">;

const SHORT_DATE: DateOptions = { month: "short", day: "numeric" };

/** Format with the year, e.g. "Dec 19, 2026" */
export const DATE_WITH_YEAR = {
  month: "short",
  day: "numeric",
  year: "numeric",
} as const;

/** Format with the day of the week, e.g. "Sat, Dec 19" */
export const DATE_WITH_WEEKDAY = {
  weekday: "short",
  month: "short",
  day: "numeric",
} as const;

/**
 * Formats an asteroid's date in the browser's language. Asteroid dates are UTC
 * calendar dates, so every user sees the same day whatever their time zone.
 *
 * @param date - An ISO date (YYYY-MM-DD, or with a time) or a Unix timestamp in ms
 * @param options - Which parts to show, by default the short month and the day
 */
export const formatUtcDate = (
  date: string | number,
  options: DateOptions = SHORT_DATE
) =>
  new Date(date).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });

/**
 * Formats two asteroid dates as one range in the browser's language, e.g.
 * "Dec 19 – 25", or "Dec 19 – 25, 2026" with `DATE_WITH_YEAR`.
 */
export const formatUtcDateRange = (
  start: string,
  end: string,
  options: DateOptions = SHORT_DATE
) => {
  // `formatRange` would write both years, which is too long for the header
  if (start.slice(0, 4) !== end.slice(0, 4)) {
    return `${formatUtcDate(start)} – ${formatUtcDate(end, options)}`;
  }

  return new Intl.DateTimeFormat(undefined, {
    ...options,
    timeZone: "UTC",
  }).formatRange(new Date(start), new Date(end));
};

/** Names the week in a sentence: its dates when it isn't this week's */
export const describePeriod = (earlierDates: string | undefined) =>
  earlierDates ? `during ${earlierDates}` : "this week";

/** Formats a Unix timestamp in ms as a UTC time, e.g. "02:04:12" */
export const formatUtcTime = (timestamp: number) =>
  new Date(timestamp).toISOString().slice(11, 19);

/**
 * Formats an ISO date and time, or a Unix timestamp in ms, as a UTC time to the
 * minute, e.g. "02:04"
 */
export const formatUtcMinute = (date: string | number) =>
  new Date(date).toISOString().slice(11, 16);

/**
 * Formats the time left until a pass, e.g. "in 3 d 2 h" or "in 45 min". Minutes
 * are rounded up, so a pass that hasn't happened yet is never 0 minutes away.
 */
export const formatCountdown = (remainingMs: number) => {
  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const minutes = totalMinutes % 60;
  const totalHours = Math.floor(totalMinutes / 60);
  const hours = totalHours % 24;
  const days = Math.floor(totalHours / 24);

  if (days > 0) return `in ${days} d ${hours} h`;
  if (hours > 0) return `in ${hours} h ${minutes} min`;
  return `in ${minutes} min`;
};
