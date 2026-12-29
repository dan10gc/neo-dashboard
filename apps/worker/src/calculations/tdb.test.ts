import { expect, it } from "vitest";

import { utcFromTdb } from "./tdb.ts";

// J2000 is 2000-01-01 12:00 TDB. This uses today's difference, not 2000's
it.each([
  ["noon", 2451545, "2000-01-01T11:58:51.000Z"],
  ["a time JPL lists as 2026-Dec-30 10:21", 2461404.93131451, "2026-12-30T10:19:56.000Z"],
  ["00:01:09 on JPL's clock, the start of a UTC day", 2461401.50080075, "2026-12-27T00:00:00.000Z"],
])("converts %s to UTC", (_, julianDate, utc) => {
  expect(utcFromTdb(julianDate).toISOString()).toBe(utc);
});
