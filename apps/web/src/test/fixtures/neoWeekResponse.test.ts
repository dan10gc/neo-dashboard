import { describe, expect, it } from "vitest";

import { mockNeoWeekResponse } from "./neoWeekResponse";

const objects = Object.values(mockNeoWeekResponse.near_earth_objects).flat();
const closest = (candidates: typeof objects) =>
  candidates.reduce((a, b) =>
    Number(a.close_approach_data[0].miss_distance.lunar) <
    Number(b.close_approach_data[0].miss_distance.lunar)
      ? a
      : b
  );

// Layout and "closest object" tests rely on these, so keep them if it's replaced
describe("mockNeoWeekResponse", () => {
  it("has as many objects as a real week", () => {
    expect(Object.keys(mockNeoWeekResponse.near_earth_objects)).toHaveLength(7);
    expect(objects).toHaveLength(40);
  });

  it("has a closest object that is not the closest PHA", () => {
    const phas = objects.filter((o) => o.is_potentially_hazardous_asteroid);

    expect(phas).toHaveLength(3);
    expect(closest(objects).name).toBe("(2020 AZ1)");
    expect(closest(phas).name).toBe("(2019 YZ3)");
  });
});
