import type { Pass } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { LUNAR_DISTANCE_AU } from "@/lib/units";
import { savedWeek, weekWithoutPaths } from "@/test/fixtures/saved-week";

import { describeScene } from "./describe-scene";

describe("describeScene", () => {
  it("has every asteroid with a path, as a PHA or Other", () => {
    const { asteroids, notDrawn } = describeScene(savedWeek);

    expect(asteroids).toHaveLength(34);
    expect(
      asteroids.filter(({ kind }) => kind === "pha").map((a) => a.designation)
    ).toEqual(expect.arrayContaining(["5693", "2026 VX3"]));
    expect(asteroids.filter(({ kind }) => kind === "other")).toHaveLength(32);
    expect(notDrawn).toBeNull();
  });

  describe("marks", () => {
    const find = (designation: string, week = savedWeek, dates?: string) =>
      describeScene(week, dates).asteroids.find(
        (asteroid) => asteroid.designation === designation
      )!;
    const names = (fact: "isClosest" | "isUncertain" | "isFarOut") =>
      describeScene(savedWeek)
        .asteroids.filter((asteroid) => asteroid[fact])
        .map(({ designation }) => designation);
    const weekWith = (designation: string, changes: Partial<Pass>) => ({
      ...savedWeek,
      passes: savedWeek.passes.map((pass) =>
        pass.designation === designation ? { ...pass, ...changes } : pass
      ),
    });

    it("the closest of the week, which always has a label", () => {
      expect(names("isClosest")).toEqual(["2026 YP"]);
      expect(find("2026 YP").label).toBe("Closest this week · 2026 YP");
      expect(find("2026 YP", savedWeek, "Dec 26 – Jan 1").label).toBe(
        "Closest · 2026 YP"
      );
    });

    it("no other asteroid when the closest can't be drawn", () => {
      const { asteroids } = describeScene(weekWithoutPaths("2026 YP"));
      expect(asteroids.some(({ isClosest }) => isClosest)).toBe(false);
    });

    it("PHAs with a label, and others without", () => {
      expect(find("5693").label).toBe("5693 (1993 EA)");
      expect(find("2026 VX3").label).toBe("2026 VX3");
      expect(find("2026 XO9").label).toBeNull();
    });

    it("uncertain paths", () => {
      expect(names("isUncertain").sort()).toEqual([
        "2020 AF2",
        "2020 AM",
        "2021 AM6",
        "2021 PF7",
        "2022 AP1",
        "2023 CS3",
        "2026 YU1",
      ]);
    });

    it("uncertain paths in words, and no words for the others", () => {
      expect(find("2021 PF7").uncertainty).toBe(
        "Uncertain path. JPL's best estimate. The asteroid is probably within 9.1 LD of this path."
      );
      expect(find("2026 YP").uncertainty).toBeNull();
    });

    it("passes over 40 LD as far out, except PHAs and the closest", () => {
      expect(names("isFarOut")).toHaveLength(16);
      expect(find("2022 YR2").isFarOut).toBe(false); // 38.9 LD
      expect(find("2026 YR1").isFarOut).toBe(true); // 40.3 LD
      expect(find("2026 VX3").isFarOut).toBe(false); // A PHA at 60.4 LD

      const at = (lunarDistances: number) => {
        const au = lunarDistances * LUNAR_DISTANCE_AU;
        const missDistanceAu = { best: au, min: au, max: au };
        return find("2026 XO9", weekWith("2026 XO9", { missDistanceAu }));
      };
      expect(at(40).isFarOut).toBe(false);
      expect(at(40.01).isFarOut).toBe(true);

      const [closest] = describeScene({
        ...savedWeek,
        passes: savedWeek.passes.filter((p) => p.designation === "2001 YO2"),
      }).asteroids;
      expect(closest).toMatchObject({ isClosest: true, isFarOut: false });
    });

    it("each with its name and miss distance", () => {
      expect(find("5693")).toMatchObject({
        name: "5693 (1993 EA)",
        missDistance: { ld: "20.7 LD", au: "0.0531 AU" },
      });
    });
  });

  it("covers the whole week, with the Moon and the Sun", () => {
    const content = describeScene(savedWeek);

    expect(content.start).toBe("2026-12-26");
    expect(content.minutes).toBe(7 * 24 * 60);
    expect(content.moon).toBe(savedWeek.moon);
    expect(content.sun).toBe(savedWeek.sun);
  });

  it("sums the week up in words", () => {
    expect(describeScene(savedWeek).summary).toBe(
      "34 asteroids passing Earth, Dec 26 to Jan 1. Closest: 2026 YP, 1.4 LD on Dec 27. Open All passes for the full list."
    );
    expect(
      describeScene({ ...savedWeek, passes: savedWeek.passes.slice(0, 1) })
        .summary
    ).toMatch(/^1 asteroid passing Earth/);
    expect(describeScene({ ...savedWeek, passes: [] }).summary).toBe(
      "No asteroids passing Earth, Dec 26 to Jan 1."
    );
  });

  it("counts the asteroids it can't draw", () => {
    const one = describeScene(weekWithoutPaths("5693"));
    expect(one.asteroids).toHaveLength(33);
    expect(one.notDrawn).toBe("1 asteroid not drawn");

    expect(describeScene(weekWithoutPaths("5693", "2026 VX3")).notDrawn).toBe(
      "2 asteroids not drawn"
    );
  });

  it("names the closest when it can't be drawn", () => {
    expect(describeScene(weekWithoutPaths("2026 YP")).notDrawn).toBe(
      "Closest this week, 2026 YP, can't be drawn."
    );
    expect(describeScene(weekWithoutPaths("2026 YP", "5693")).notDrawn).toBe(
      "Closest this week, 2026 YP, can't be drawn. 1 other asteroid not drawn."
    );
    expect(
      describeScene(weekWithoutPaths("2026 YP"), "Dec 26 – Jan 1").notDrawn
    ).toBe("Closest during Dec 26 – Jan 1, 2026 YP, can't be drawn.");
  });
});
