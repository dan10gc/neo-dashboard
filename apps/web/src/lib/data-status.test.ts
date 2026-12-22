import { describe, expect, it } from "vitest";

import { getDataStatus } from "./data-status";

const UPDATED_AT = Date.parse("2026-12-21T10:00:00Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const statusAfter = (age: number, updateFailed = false) =>
  getDataStatus({
    dataUpdatedAt: UPDATED_AT,
    updateFailed,
    now: UPDATED_AT + age,
  });

describe("getDataStatus", () => {
  it.each([
    { age: 0, label: "just now" },
    { age: MINUTE - 1, label: "just now" },
    { age: 2 * MINUTE, label: "2m ago" },
    { age: HOUR - 1, label: "59m ago" },
  ])("is live $label after $age ms", ({ age, label }) => {
    expect(statusAfter(age)).toEqual({ isLive: true, age: label });
  });

  it.each([
    { age: HOUR, label: "1h ago" },
    { age: 3.9 * HOUR, label: "3h ago" },
    { age: 24 * HOUR, label: "1d ago" },
    { age: 50 * HOUR, label: "2d ago" },
  ])("is delayed $label after $age ms", ({ age, label }) => {
    expect(statusAfter(age)).toEqual({ isLive: false, age: label });
  });

  it("is delayed when the last update failed, however new the data is", () => {
    expect(statusAfter(2 * MINUTE, true)).toEqual({
      isLive: false,
      age: "2m ago",
    });
  });

  it("treats data newer than the current time as new", () => {
    expect(statusAfter(-500)).toEqual({ isLive: true, age: "just now" });
  });
});
