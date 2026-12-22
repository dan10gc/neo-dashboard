/** Format with the year, e.g. "Dec 19, 2026" */
export const DATE_WITH_YEAR = {
  month: "short",
  day: "numeric",
  year: "numeric",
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
  options: Omit<Intl.DateTimeFormatOptions, "timeZone"> = {
    month: "short",
    day: "numeric",
  }
) =>
  new Date(date).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });

/**
 * Formats two asteroid dates as one range in the browser's language, e.g.
 * "Dec 19 – 25", or "Dec 19 – 25, 2026" with `DATE_WITH_YEAR`.
 */
export const formatUtcDateRange = (
  start: string,
  end: string,
  options: Omit<Intl.DateTimeFormatOptions, "timeZone"> = {
    month: "short",
    day: "numeric",
  }
) => {
  // `formatRange` always adds the years when they differ
  const crossesYears = start.slice(0, 4) !== end.slice(0, 4);
  if (crossesYears && !options.year) {
    return `${formatUtcDate(start, options)} – ${formatUtcDate(end, options)}`;
  }

  return new Intl.DateTimeFormat(undefined, {
    ...options,
    timeZone: "UTC",
  }).formatRange(new Date(start), new Date(end));
};

/** Formats a Unix timestamp in ms as a UTC time, e.g. "02:04:12" */
export const formatUtcTime = (timestamp: number) =>
  new Date(timestamp).toISOString().slice(11, 19);
