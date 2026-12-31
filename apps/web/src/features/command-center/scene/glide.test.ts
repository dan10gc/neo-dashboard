import { describe, expect, it } from "vitest";

import { glideAt } from "./glide";

describe("glideAt", () => {
  const glide = { from: [0, 10], to: [8, 10], start: 1000 };

  it("goes from one place to the other in 600 ms, and slows down", () => {
    expect(glideAt(glide, 1000)).toEqual({ values: [0, 10], isDone: false });
    expect(glideAt(glide, 1300)).toEqual({ values: [7, 10], isDone: false });
    expect(glideAt(glide, 1600)).toEqual({ values: [8, 10], isDone: true });
    expect(glideAt(glide, 9000)).toEqual({ values: [8, 10], isDone: true });
  });

  it("can already be there", () => {
    expect(glideAt({ ...glide, start: -Infinity }, 0).isDone).toBe(true);
  });
});
