import { describe, expect, it } from "vitest";

import { isInWindow, trackingWindow } from "./tracking-window.ts";

it.each([
  ["the first moment of a day", "2026-12-26T00:00:00.000Z"],
  ["the last moment of a day", "2026-12-26T23:59:59.999Z"],
])("covers 7 UTC days from %s", (_, now) => {
  expect(trackingWindow(new Date(now))).toEqual({
    start: "2026-12-26",
    end: "2027-01-01",
  });
});

describe("isInWindow", () => {
  const window = { start: "2026-12-26", end: "2027-01-01" };

  it.each([
    ["2026-12-25T23:59:59Z", false],
    ["2026-12-26T00:00:00Z", true],
    ["2027-01-01T23:59:59Z", true],
    ["2027-01-02T00:00:00Z", false],
  ])("%s: %s", (time, expected) => {
    expect(isInWindow(new Date(time), window)).toBe(expected);
  });
});
