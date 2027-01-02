import { describe, expect, it } from "vitest";

import { describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { type Size, buildFrame, traceScene } from "./build-frame";
import { START_CAMERA } from "./camera";
import { fitBetween } from "./fit-between";
import { boxOf, isOverlapping } from "./place-labels";

const week = traceScene(describeScene(savedWeek));

/** The scale note and the view buttons, as the page has them */
const cornersOf = ({ width, height }: Size) => ({
  note: { left: 8, right: 403, top: height - 48, bottom: height - 4 },
  buttons: {
    left: width - 115,
    right: width - 8,
    top: height - 48,
    bottom: height - 4,
  },
});

const centerOf = (size: Size) => {
  const { note, buttons } = cornersOf(size);
  const edges = fitBetween(size, note, buttons);
  return edges && (edges.left + size.width - edges.right) / 2;
};

describe("fitBetween", () => {
  it.each([
    { width: 844, height: 187 },
    { width: 844, height: 137 },
    { width: 667, height: 172 },
  ])(
    "keeps every asteroid and label clear of both through a whole turn, at $width × $height",
    (size) => {
      const { note, buttons } = cornersOf(size);
      const controls = fitBetween(size, note, buttons)!;
      const corners = [note, buttons];

      for (let degrees = 0; degrees < 360; degrees += 2) {
        const yaw = (degrees * Math.PI) / 180;
        const { markers, sun, rings } = buildFrame(
          week,
          0,
          { ...START_CAMERA, yaw },
          size,
          { controls, corners }
        );
        for (const { x, y } of markers) {
          expect(y).toBeGreaterThan(8);
          expect(y).toBeLessThan(size.height - 8);
          for (const { left, right, top } of corners) {
            expect(x > left && x < right && y > top).toBe(false);
          }
        }
        for (const { label } of [...markers, ...rings, sun]) {
          if (!label) continue;
          for (const corner of corners) {
            expect(
              isOverlapping(boxOf(label), corner),
              `${label.text} at ${degrees}°`
            ).toBe(false);
          }
        }
      }
    }
  );

  it("stays in the middle where there is room", () => {
    expect(centerOf({ width: 1000, height: 187 })).toBe(500);
  });

  it("moves no further than it has to", () => {
    expect(centerOf({ width: 844, height: 187 })).toBeGreaterThan(422);
    expect(centerOf({ width: 844, height: 187 })).toBeLessThan(480);
  });

  it("moves to the left for wide buttons", () => {
    const size = { width: 844, height: 187 };
    const top = 139;
    const edges = fitBetween(
      size,
      { left: 8, right: 100, top, bottom: 183 },
      { left: 450, right: 836, top, bottom: 183 }
    )!;
    expect(edges.left).toBe(0);
    expect(edges.right).toBeGreaterThan(0);
  });

  it("gives nothing when it doesn't fit between them", () => {
    expect(centerOf({ width: 656, height: 296 })).toBeNull();
  });
});
