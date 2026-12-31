import { describe, expect, it } from "vitest";

import { savedWeek } from "@/test/fixtures/saved-week";

import {
  findLinkedPass,
  getAsteroidUrl,
  getJplRecordUrl,
  parseDesignation,
  toAsteroidParam,
} from "./asteroid-link";

const find = (param: string) =>
  findLinkedPass(savedWeek.passes, param)?.designation;

describe("Asteroid links", () => {
  it("write a designation with hyphens for spaces", () => {
    expect(toAsteroidParam("2026 YP")).toBe("2026-YP");
    expect(toAsteroidParam("5693")).toBe("5693");
  });

  it("find a pass whatever the letter case, and with spaces", () => {
    expect(find("2026-YP")).toBe("2026 YP");
    expect(find("2026-yp")).toBe("2026 YP");
    expect(find("2026 yp")).toBe("2026 YP");
    expect(find("5693")).toBe("5693");
    expect(find("2026-Y")).toBeUndefined();
    expect(find("569")).toBeUndefined();
  });

  it.each([
    ["5693", "5693"],
    ["2026-yp", "2026 YP"],
    ["2026 YP", "2026 YP"],
    ["2026-AB12", "2026 AB12"],
    ["2040-P-L", "2040 P-L"],
    ["2040-t-3", "2040 T-3"],
  ])("read %s as the designation %s", (param, expected) => {
    expect(parseDesignation(param)).toBe(expected);
  });

  it.each([
    "",
    "hello",
    "0",
    "2026-Y",
    "2026-YP-",
    "2040-T-4",
    "2026-AB12345",
    "12345678",
    "9".repeat(10_000),
    "<script>alert(1)</script>",
    "javascript:alert(1)",
    "https://example.com",
    "//example.com",
    "2026-YP/../x",
    "2026-YP is about to hit Earth",
    "2026-YP\nhello",
    "2026-YP\n",
  ])("don't read %j as a designation", (param) => {
    expect(parseDesignation(param)).toBeNull();
  });

  it("lead to JPL's record", () => {
    expect(getJplRecordUrl("2026 YP")).toBe(
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2026%20YP"
    );
  });

  it("are shared without the rest of the current address", () => {
    expect(getAsteroidUrl("2026 YP")).toBe(
      `${window.location.origin}/?asteroid=2026-YP`
    );
  });
});
