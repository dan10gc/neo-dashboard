import { describe, expect, it } from "vitest";

import { isUncertainPath, maxUncertaintyKm } from "./uncertain-path.ts";

describe("maxUncertaintyKm", () => {
  it("combines the three directions, as 3-sigma, at its largest", () => {
    // 1-sigma: 3 and then 13 km in total
    const oneSigma = [
      [2, 2, 1],
      [3, 4, 12],
      [1, 2, 2],
    ] as [number, number, number][];

    expect(maxUncertaintyKm(oneSigma)).toBe(39);
  });

  it("is unknown when JPL leaves it out of any point", () => {
    expect(maxUncertaintyKm([[2, 2, 1], null])).toBeNull();
  });
});

describe("isUncertainPath", () => {
  const FAR_KM = 20_000_000;

  it.each([
    { uncertaintyKm: 384_400, uncertain: false },
    { uncertaintyKm: 384_401, uncertain: true },
  ])("is $uncertain at $uncertaintyKm km, where 1 LD is 384,400", ({ uncertaintyKm, uncertain }) => {
    expect(isUncertainPath(uncertaintyKm, FAR_KM)).toBe(uncertain);
  });

  it.each([
    { uncertaintyKm: 50_000, uncertain: false },
    { uncertaintyKm: 50_001, uncertain: true },
  ])("is $uncertain at $uncertaintyKm km for a pass at 500,000 km", ({ uncertaintyKm, uncertain }) => {
    expect(isUncertainPath(uncertaintyKm, 500_000)).toBe(uncertain);
  });

  it("is true when JPL gives no uncertainty", () => {
    expect(isUncertainPath(null, FAR_KM)).toBe(true);
  });
});
