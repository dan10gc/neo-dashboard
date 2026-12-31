import { describe, expect, it } from "vitest";

import { savedWeek } from "@/test/fixtures/saved-week";

import {
  describeDistanceUncertainty,
  describeTimeUncertainty,
} from "./describe-uncertainty";

const savedPass = (designation: string) =>
  savedWeek.passes.find((pass) => pass.designation === designation)!;

describe("describeTimeUncertainty", () => {
  it.each([
    { sigma: "< 00:01", text: "± less than 1 min" },
    { sigma: "00:00", text: "± less than 1 min" },
    { sigma: "00:01", text: "± 1 min" },
    { sigma: "00:08", text: "± 8 min" },
    { sigma: "01:00", text: "± 1 h" },
    { sigma: "18:19", text: "± 18 h 19 min" },
    { sigma: "3_22:06", text: "± 3 d 22 h" },
    { sigma: "3_00:06", text: "± 3 d" },
    { sigma: "120_04:30", text: "± 120 d 4 h" },
    { sigma: null, text: "Uncertainty unknown" },
    // Not a format we know, so it's shown as JPL writes it
    { sigma: "2 weeks", text: "± 2 weeks" },
  ])("writes $sigma as $text", ({ sigma, text }) => {
    expect(describeTimeUncertainty(sigma)).toBe(text);
  });
});

describe("describeDistanceUncertainty", () => {
  it("gives the range the asteroid is probably in", () => {
    expect(
      describeDistanceUncertainty(savedPass("2021 PF7").missDistanceAu)
    ).toBe("Probably 7.9–23.9 LD");
  });

  it("has no range when both ends look the same", () => {
    expect(
      describeDistanceUncertainty(savedPass("5693").missDistanceAu)
    ).toBe("± less than 0.1 LD");
  });
});
