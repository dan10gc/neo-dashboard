import { describe, expect, it } from "vitest";

import { START_CAMERA } from "./camera";
import { createScaleChange } from "./scale-change";

/** Longer than any change takes */
const LATER = 10_000;
const COMPRESSED = { view: null, isMoving: false };

/** Opens an asteroid at time 0, from a zoom of 3 */
const open = (designation = "2026 A") => {
  const change = createScaleChange();
  change.set(designation);
  const zoom = change.begin(3, 0, 0);
  return { change, zoom };
};
const shareAt = (change: ReturnType<typeof createScaleChange>, now: number) =>
  change.at(now).view?.share;

describe("the change to true scale", () => {
  it("does nothing until it's asked for", () => {
    const change = createScaleChange();
    expect(change.begin(3, 0, 0)).toBeNull();
    expect(change.at(0)).toEqual(COMPRESSED);
    expect(change.isTrueScale()).toBe(false);
    expect(change.isReturning()).toBe(false);
  });

  it("goes gradually, with everything in frame", () => {
    const { change, zoom } = open();
    expect(zoom).toBe(START_CAMERA.zoom);
    expect(change.isTrueScale()).toBe(true);
    expect(change.at(0)).toEqual({
      view: { designation: "2026 A", share: 0 },
      isMoving: true,
    });
    const halfway = shareAt(change, 100);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);
    // Only the first `begin` starts it
    expect(change.begin(1, 100, 100)).toBeNull();
    expect(change.at(LATER)).toEqual({
      view: { designation: "2026 A", share: 1 },
      isMoving: false,
    });
  });

  it("arrives at once from a start of -Infinity", () => {
    const change = createScaleChange();
    change.set("2026 A");
    change.begin(3, 0, -Infinity);
    expect(shareAt(change, 0)).toBe(1);
  });

  it("returns to the zoom from before, and still shows the asteroid meanwhile", () => {
    const { change } = open();
    change.at(LATER);
    change.set(null);
    expect(change.isReturning()).toBe(true);
    expect(change.begin(12, LATER, LATER)).toBe(3);

    const { view, isMoving } = change.at(LATER + 100);
    expect(view?.designation).toBe("2026 A");
    expect(view?.share).toBeLessThan(1);
    expect(isMoving).toBe(true);
    expect(change.begin(12, LATER + 100, LATER + 100)).toBeNull();

    expect(change.at(2 * LATER)).toEqual(COMPRESSED);
    expect(change.isReturning()).toBe(false);
  });

  it("turns back before it arrives, without a jump", () => {
    const { change } = open();
    const halfway = shareAt(change, 100)!;
    change.set(null);
    expect(change.begin(2, 100, 100)).toBe(3);
    expect(shareAt(change, 100)).toBeCloseTo(halfway);
    expect(shareAt(change, 200)).toBeLessThan(halfway);
  });

  it("opens again on the way back, and keeps the zoom from before", () => {
    const { change } = open();
    change.set(null);
    change.begin(1, LATER, LATER);
    const halfway = shareAt(change, LATER + 100)!;

    change.set("2026 A");
    expect(change.begin(2, LATER + 100, LATER + 100)).toBe(START_CAMERA.zoom);
    expect(shareAt(change, LATER + 100)).toBeCloseTo(halfway);
    expect(shareAt(change, LATER + 200)).toBeGreaterThan(halfway);

    change.set(null);
    expect(change.begin(1, 2 * LATER, 2 * LATER)).toBe(3);
  });

  it("starts over for another asteroid, and keeps the zoom from before", () => {
    const { change } = open();
    change.set("2026 B");
    expect(change.begin(5, LATER, LATER)).toBe(START_CAMERA.zoom);
    expect(change.at(LATER).view).toEqual({ designation: "2026 B", share: 0 });

    change.set(null);
    expect(change.begin(5, 2 * LATER, 2 * LATER)).toBe(3);
  });
});
