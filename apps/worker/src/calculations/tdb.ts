const DAY_MS = 24 * 60 * 60 * 1000;
const UNIX_EPOCH_JULIAN_DATE = 2440587.5;

/**
 * How far TDB, the time scale of JPL's close-approach list, is ahead of UTC:
 * 32.184 s plus 37 leap seconds. It changes only if a leap second is added,
 * and none has been since 2017.
 */
const TDB_AHEAD_OF_UTC_MS = 69_184;

/** Converts a TDB Julian date to UTC, rounded to the second */
export function utcFromTdb(julianDate: number): Date {
  const tdbMs = (julianDate - UNIX_EPOCH_JULIAN_DATE) * DAY_MS;
  return new Date(Math.round((tdbMs - TDB_AHEAD_OF_UTC_MS) / 1000) * 1000);
}
