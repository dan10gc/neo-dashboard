import { describe, expect, it } from "vitest";

import {
  convertSpeed,
  formatAu,
  formatSize,
  formatSizeRange,
  formatSpeed,
} from "./units";

describe("formatSize", () => {
  it.each([
    [0.4, "<1 m"],
    [1, "1 m"],
    [8.59, "8 m"],
    [999, "999 m"],
    [999.9, "999 m"],
    [1000, "1.0 km"],
    [1500, "1.5 km"],
    [70710, "70.7 km"],
  ])("formats %f meters as %s in metric", (meters, formatted) => {
    expect(formatSize(meters, "metric")).toBe(formatted);
  });

  it.each([
    [0.3, "<1 ft"],
    [0.3048, "1 ft"],
    // Not 26 ft, which 8 m would be
    [8.59, "28 ft"],
    [304.8, "1,000 ft"],
    [1500, "4,921 ft"],
    [1609.3, "5,279 ft"],
    [1609.344, "1.0 mi"],
    [70710, "43.9 mi"],
  ])("formats %f meters as %s in imperial", (meters, formatted) => {
    expect(formatSize(meters, "imperial")).toBe(formatted);
  });
});

describe("formatSizeRange", () => {
  it.each([
    [36.9, 82.6, "36–82 m"],
    [1171, 2618.4, "1.2–2.6 km"],
    [700, 1565.2, "700 m–1.6 km"],
    [1.1, 1.9, "1 m"],
  ])("formats %f to %f meters as %s in metric", (min, max, formatted) => {
    expect(formatSizeRange(min, max, "metric")).toBe(formatted);
  });

  it("uses feet and miles in imperial", () => {
    expect(formatSizeRange(36.9, 82.6, "imperial")).toBe("121–270 ft");
    expect(formatSizeRange(1171, 2618.4, "imperial")).toBe("3,841 ft–1.6 mi");
  });
});

describe("speed", () => {
  it("converts km/s to mi/s", () => {
    expect(convertSpeed(1.609344, "imperial")).toBeCloseTo(1);
    expect(convertSpeed(12.2, "metric")).toBe(12.2);
  });

  it("is formatted with one decimal and its unit", () => {
    expect(formatSpeed(12.24, "metric")).toBe("12.2 km/s");
    expect(formatSpeed(12.24, "imperial")).toBe("7.6 mi/s");
  });
});

describe("formatAu", () => {
  it("has 4 decimals", () => {
    expect(formatAu(0.05733)).toBe("0.0573 AU");
  });
});
