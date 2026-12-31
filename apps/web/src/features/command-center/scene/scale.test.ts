import { describe, expect, it } from "vitest";

import { compress, toScenePosition } from "./scale";

const LD = 384_400;

describe("compress", () => {
  it("gives the space near Earth more room", () => {
    expect(compress(0)).toBe(0);
    // log2(2) / log2(91), log2(16) / log2(91) and the edge, by hand
    expect(compress(1)).toBeCloseTo(0.15366, 5);
    expect(compress(15)).toBeCloseTo(0.61465, 5);
    expect(compress(90)).toBe(1);
  });
});

describe("toScenePosition", () => {
  it("lays the plane of Earth's orbit flat, with its north up", () => {
    const edge = 90 * LD;
    const rounded = (km: [number, number, number]) =>
      toScenePosition(km).map((value) => Math.round(value * 1e6) / 1e6 + 0);

    expect(rounded([edge, 0, 0])).toEqual([1, 0, 0]);
    expect(rounded([0, edge, 0])).toEqual([0, 0, -1]);
    expect(rounded([0, 0, edge])).toEqual([0, 1, 0]);
  });

  it("changes the distance but not the direction", () => {
    // 3-4-0 triangle, 15 LD away
    const [x, y, z] = toScenePosition([9 * LD, 12 * LD, 0]);

    expect(x).toBeCloseTo(0.61465 * 0.6, 4);
    expect(y).toBeCloseTo(0, 10);
    expect(z).toBeCloseTo(-0.61465 * 0.8, 4);
  });

  it("puts Earth's center at the center", () => {
    expect(toScenePosition([0, 0, 0])).toEqual([0, 0, 0]);
  });
});
