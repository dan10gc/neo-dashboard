import { describe, expect, it } from "vitest";

import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";

import {
  DATE_WITH_YEAR,
  formatCountdown,
  formatUtcDateRange,
  formatUtcTime,
} from "./dates";

// Browsers put thin spaces around the dash
const range = (...args: Parameters<typeof formatUtcDateRange>) =>
  formatUtcDateRange(...args).replace(/\s/g, " ");

describe("UTC formatting", () => {
  resetBrowserSettingsAfterEach();

  it.each([
    ["2026-12-21", "2026-12-27", "Dec 21 – 27", "Dec 21 – 27, 2026"],
    ["2026-11-28", "2026-12-04", "Nov 28 – Dec 4", "Nov 28 – Dec 4, 2026"],
    ["2026-12-28", "2027-01-03", "Dec 28 – Jan 3", "Dec 28 – Jan 3, 2027"],
  ])("writes %s to %s as a range", async (start, end, short, long) => {
    await setLanguage("en-US");
    await setTimeZone("America/Los_Angeles");

    expect(range(start, end)).toBe(short);
    expect(range(start, end, DATE_WITH_YEAR)).toBe(long);
  });

  it("writes the time in UTC on a 24-hour clock", async () => {
    await setLanguage("en-US");
    await setTimeZone("America/Los_Angeles");

    expect(formatUtcTime(Date.parse("2026-12-21T00:04:09Z"))).toBe("00:04:09");
    expect(formatUtcTime(Date.parse("2026-12-21T18:30:00Z"))).toBe("18:30:00");
  });
});

describe("formatCountdown", () => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it.each([
    [3 * DAY + 2 * HOUR + 59 * MINUTE, "in 3 d 2 h"],
    [DAY, "in 1 d 0 h"],
    [DAY - MINUTE, "in 23 h 59 min"],
    [HOUR, "in 1 h 0 min"],
    [HOUR - MINUTE, "in 59 min"],
    [MINUTE, "in 1 min"],
    // Never "in 0 min": the pass hasn't happened yet
    [1_000, "in 1 min"],
  ])("writes %i ms as %s", (remaining, expected) => {
    expect(formatCountdown(remaining)).toBe(expected);
  });
});
