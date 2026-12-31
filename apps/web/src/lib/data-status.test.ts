import { describe, expect, it } from "vitest";

import { getDataStatus } from "./data-status";

const week = {
  start: "2026-12-26",
  end: "2027-01-01",
  checkedAt: "2026-12-26T17:00:00.000Z",
};

const statusAt = (now: string, checkedAt = week.checkedAt) =>
  getDataStatus({ ...week, checkedAt }, Date.parse(now));

describe("getDataStatus", () => {
  it.each([
    { now: "2026-12-26T17:00:59Z", label: "Updated just now" },
    { now: "2026-12-26T17:01:00Z", label: "Updated 1m ago" },
    { now: "2026-12-26T17:40:00Z", label: "Updated 40m ago" },
    { now: "2026-12-26T18:00:00Z", label: "Updated 1h ago" },
    { now: "2026-12-26T19:59:59Z", label: "Updated 2h ago" },
    { now: "2026-12-26T20:00:00Z", label: "Delayed · updated 3h ago" },
    { now: "2026-12-26T21:00:00Z", label: "Delayed · updated 4h ago" },
    { now: "2026-12-27T17:00:00Z", label: "Delayed · updated 1d ago" },
    { now: "2026-12-29T16:00:00Z", label: "Delayed · updated 2d ago" },
  ])("says $label at $now", ({ now, label }) => {
    expect(statusAt(now).label).toBe(label);
  });

  it("treats a check newer than the visitor's clock as new", () => {
    expect(statusAt("2026-12-26T16:58:00Z").label).toBe("Updated just now");
  });

  it.each([
    { when: "delayed on its first day", now: "2026-12-26T23:59:59Z" },
    {
      when: "waiting for the new week just after 00:00 UTC",
      now: "2026-12-27T00:20:00Z",
      checkedAt: "2026-12-26T23:00:00Z",
    },
  ])("is the current week when $when", ({ now, checkedAt }) => {
    expect(statusAt(now, checkedAt).week).toBe("current");
  });

  it.each([
    { when: "from the next UTC day", now: "2026-12-27T00:00:00Z" },
    { when: "until its last moment", now: "2027-01-01T23:59:59Z" },
  ])("is an earlier week when delayed, $when", ({ now }) => {
    expect(statusAt(now).week).toBe("earlier");
  });

  it("has ended once its last UTC day is over", () => {
    expect(statusAt("2027-01-02T00:00:00Z").week).toBe("ended");
  });
});
