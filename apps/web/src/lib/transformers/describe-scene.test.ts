import type { CloseApproaches } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { savedWeek } from "@/test/fixtures/saved-week";

import { describeScene } from "./describe-scene";

const withoutPaths = (...designations: string[]): CloseApproaches => ({
  ...savedWeek,
  passes: savedWeek.passes.map((pass) =>
    designations.includes(pass.designation) ? { ...pass, path: null } : pass
  ),
});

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
    const one = describeScene(withoutPaths("5693"));
    expect(one.asteroids).toHaveLength(33);
    expect(one.notDrawn).toBe("1 asteroid not drawn");

    expect(describeScene(withoutPaths("5693", "2026 VX3")).notDrawn).toBe(
      "2 asteroids not drawn"
    );
  });

  it("names the closest when it can't be drawn", () => {
    expect(describeScene(withoutPaths("2026 YP")).notDrawn).toBe(
      "Closest this week, 2026 YP, can't be drawn."
    );
    expect(describeScene(withoutPaths("2026 YP", "5693")).notDrawn).toBe(
      "Closest this week, 2026 YP, can't be drawn. 1 other asteroid not drawn."
    );
    expect(
      describeScene(withoutPaths("2026 YP"), "Dec 26 – Jan 1").notDrawn
    ).toBe("Closest during Dec 26 – Jan 1, 2026 YP, can't be drawn.");
  });
});
