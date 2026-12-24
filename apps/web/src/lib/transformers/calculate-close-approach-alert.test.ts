import { describe, expect, it } from "vitest";

import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import type { NearEarthObject, NeoFeedResponse } from "@/types/neo";

import { assessCloseApproaches } from "./calculate-close-approach-alert";

const [template] = mockNeoResponse.near_earth_objects["2024-01-01"];

interface TestObject {
  name?: string;
  pha?: boolean;
  au?: string;
  kmPerSecond?: string;
}

const neo = ({
  name = "(2026 AA)",
  pha = false,
  au = "0.2",
  kmPerSecond = "10",
}: TestObject): NearEarthObject => {
  const [approach] = template.close_approach_data;
  return {
    ...template,
    name,
    is_potentially_hazardous_asteroid: pha,
    close_approach_data: [
      {
        ...approach,
        miss_distance: { ...approach.miss_distance, astronomical: au },
        relative_velocity: {
          ...approach.relative_velocity,
          kilometers_per_second: kmPerSecond,
        },
      },
    ],
  };
};

/** A feed with each group of objects on its own day */
const feed = (...days: TestObject[][]): NeoFeedResponse => ({
  ...mockNeoResponse,
  near_earth_objects: Object.fromEntries(
    days.map((objects, day) => [`2026-12-2${day}`, objects.map(neo)])
  ),
});

describe("assessCloseApproaches", () => {
  it.each([
    { au: "0.1000001", score: 1, name: "Routine" },
    { au: "0.1", score: 2, name: "Tracked" },
    { au: "0.0500001", score: 2, name: "Tracked" },
    { au: "0.05", score: 3, name: "Close" },
    { au: "0.0100001", score: 3, name: "Close" },
    { au: "0.01", score: 4, name: "Very close" },
    { au: "0.00258", score: 4, name: "Very close" },
    { au: "0.00257", score: 5, name: "Inside the Moon's orbit" },
    { au: "0.0001", score: 5, name: "Inside the Moon's orbit" },
  ])("is level $score $name for a PHA at $au AU", ({ au, score, name }) => {
    const { level } = assessCloseApproaches(feed([{ pha: true, au }]));

    expect(level).toMatchObject({ score, name });
  });

  it("takes the level from the closest PHA on any day, not from closer objects", () => {
    const { level, closestPha, closestObject } = assessCloseApproaches(
      feed(
        [{ name: "Far PHA", pha: true, au: "0.3" }],
        [
          { name: "Closest PHA", pha: true, au: "0.04" },
          { name: "Closer object", au: "0.001" },
        ],
        [{ name: "Another PHA", pha: true, au: "0.09" }]
      )
    );

    expect(level.score).toBe(3);
    expect(closestPha?.name).toBe("Closest PHA");
    expect(closestObject?.name).toBe("Closer object");
  });

  it("is level 1 with no PHA when no object is one, however close they pass", () => {
    const { level, closestPha, closestObject, totalPhas } =
      assessCloseApproaches(feed([{ name: "Near", au: "0.001" }]));

    expect(level).toMatchObject({ score: 1, name: "Routine" });
    expect(closestPha).toBeUndefined();
    expect(totalPhas).toBe(0);
    expect(closestObject?.name).toBe("Near");
  });

  it("is level 1 with no objects at all", () => {
    expect(assessCloseApproaches(feed())).toMatchObject({
      level: { score: 1 },
      totalTracked: 0,
      totalPhas: 0,
      closestPha: undefined,
      closestObject: undefined,
      fastestKmPerSecond: undefined,
    });
  });

  it("takes the fastest speed from any object", () => {
    const { fastestKmPerSecond } = assessCloseApproaches(
      feed(
        [{ pha: true, kmPerSecond: "9.5" }],
        [{ kmPerSecond: "28.17" }, { kmPerSecond: "10.2" }]
      )
    );

    expect(fastestKmPerSecond).toBe(28.17);
  });

  it("describes a real week of 40 objects", () => {
    expect(assessCloseApproaches(mockNeoWeekResponse)).toEqual({
      level: expect.objectContaining({ score: 2, name: "Tracked" }),
      totalTracked: 40,
      totalPhas: 3,
      closestPha: expect.objectContaining({
        name: "(2019 YZ3)",
        diameter: expect.closeTo(334.23, 2),
        lunarDistances: 22.8487852319,
        time: Date.parse("2026-12-25T19:16:00Z"),
      }),
      closestObject: expect.objectContaining({
        name: "(2020 AZ1)",
        diameter: expect.closeTo(28.45, 2),
        lunarDistances: 22.2993464609,
        time: Date.parse("2026-12-22T14:26:00Z"),
      }),
      fastestKmPerSecond: 28.1701932558,
    });
  });
});
