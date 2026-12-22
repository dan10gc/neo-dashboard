/**
 * Formats an asteroid's date in the browser's language. Asteroid dates are UTC
 * calendar dates, so every user sees the same day whatever their time zone.
 *
 * @param date - A calendar date (YYYY-MM-DD) or a Unix timestamp in ms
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
