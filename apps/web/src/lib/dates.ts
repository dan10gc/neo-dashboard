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
