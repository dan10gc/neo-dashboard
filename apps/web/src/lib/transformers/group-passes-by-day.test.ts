import { describe, expect, it } from "vitest";

import { savedWeek } from "@/test/fixtures/saved-week";

import { groupPassesByDay } from "./group-passes-by-day";

const [firstPass] = savedWeek.passes;

describe("groupPassesByDay", () => {
  it("lists every pass of the saved week under its UTC day, in order", () => {
    const days = groupPassesByDay(savedWeek);

    expect(days.map(({ date, passes }) => [date, passes.length])).toEqual([
      ["2026-12-26", 7],
      ["2026-12-27", 8],
      ["2026-12-28", 6],
      ["2026-12-29", 2],
      ["2026-12-30", 5],
      ["2026-12-31", 4],
      ["2027-01-01", 2],
    ]);
    expect(days[0].passes.map(({ name }) => name)).toEqual([
      "2026 YR1",
      "2026 YE1",
      "2015 XN",
      "2026 VX3",
      "2021 PF7",
      "2026 MF2",
      "2009 DT10",
    ]);
  });

  it("gives each pass's name, kind, time and miss distance", () => {
    const pha = groupPassesByDay(savedWeek)
      .flatMap(({ passes }) => passes)
      .find(({ designation }) => designation === "5693");

    expect(pha).toEqual({
      designation: "5693",
      name: "5693 (1993 EA)",
      isPha: true,
      closestAt: "2026-12-30T10:19:56.000Z",
      missDistanceAu: 0.0530701948279121,
      lunarDistances: expect.closeTo(20.65, 2) as number,
      isClosestThisWeek: false,
    });
  });

  it("marks only the closest pass of the week", () => {
    const closest = groupPassesByDay(savedWeek)
      .flatMap(({ passes }) => passes)
      .filter(({ isClosestThisWeek }) => isClosestThisWeek);

    expect(closest.map(({ name }) => name)).toEqual(["2026 YP"]);
  });

  it("separates passes on either side of midnight UTC", () => {
    const passes = ["2026-12-26T23:59:59.000Z", "2026-12-27T00:00:00.000Z"].map(
      (closestAt) => ({ ...firstPass, closestAt })
    );

    expect(groupPassesByDay({ passes }).map(({ date }) => date)).toEqual([
      "2026-12-26",
      "2026-12-27",
    ]);
  });

  it("has no days without passes", () => {
    expect(groupPassesByDay({ passes: [] })).toEqual([]);
  });
});
