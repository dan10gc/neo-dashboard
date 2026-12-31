import type { PathPoint } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { buildFrame, traceScene } from "./build-frame";
import { type Camera, START_CAMERA, turn, zoom } from "./camera";

const DESKTOP = { width: 884, height: 800 };
const PHONE = { width: 390, height: 640 };
const LD = 384_400;
const NOON = 12 * 60;

const week = traceScene(describeScene(savedWeek));

/** From the side, level with the plane of Earth's orbit */
const LEVEL: Camera = { yaw: 0, pitch: 0, zoom: 1 };

/** The saved week with one PHA, which stays in one place */
const withAsteroidAt = (x: number, y: number, z: number) => {
  const point: PathPoint = [0, x * LD, y * LD, z * LD, 0, 0, 0];
  return traceScene({
    ...describeScene(savedWeek),
    asteroids: [{ designation: "2026 A", kind: "pha", points: [point] }],
  });
};

const marker = (camera: Camera, at: [number, number, number]) =>
  buildFrame(withAsteroidAt(...at), 0, camera, DESKTOP).markers[0];

describe("buildFrame", () => {
  it("has Earth in the center, and a marker and a path for every asteroid", () => {
    const frame = buildFrame(week, NOON, START_CAMERA, DESKTOP);

    expect(frame.earth).toMatchObject({ x: 442, y: 400 });
    expect(frame.markers).toHaveLength(34);
    expect(frame.markers.filter(({ kind }) => kind === "pha")).toHaveLength(2);
    expect(frame.paths).toHaveLength(34);
    expect(frame.moonPath.length).toBeGreaterThanOrEqual(169);
  });

  it("puts an asteroid in its real direction", () => {
    expect(marker(LEVEL, [20, 0, 0]).x).toBeGreaterThan(442);
    expect(marker(LEVEL, [20, 0, 0]).y).toBeCloseTo(400);
    expect(marker(LEVEL, [0, 0, 20]).x).toBeCloseTo(442);
    expect(marker(LEVEL, [0, 0, 20]).y).toBeLessThan(400);
    // JPL's y points away from the viewer
    expect(marker(LEVEL, [0, 20, 0]).depth).toBeLessThan(0);
    expect(marker(LEVEL, [0, -20, 0]).depth).toBeGreaterThan(0);
  });

  it("draws what is nearer to the viewer larger", () => {
    const near = marker(LEVEL, [0, -20, 0]);
    const far = marker(LEVEL, [0, 20, 0]);

    expect(near.scale).toBeGreaterThan(1);
    expect(far.scale).toBeLessThan(1);
  });

  it("drops a line from each asteroid to the plane of Earth's orbit", () => {
    const { x, y, foot } = marker(LEVEL, [20, 0, 20]);

    expect(foot.x).toBeCloseTo(x, 0);
    expect(foot.y).toBeCloseTo(400);
    expect(y).toBeLessThan(foot.y);
  });

  it("moves the asteroids and the Moon with the time", () => {
    const start = buildFrame(week, 0, START_CAMERA, DESKTOP);
    const later = buildFrame(week, 3 * 24 * 60, START_CAMERA, DESKTOP);

    expect(later.moon.x).not.toBeCloseTo(start.moon.x, 0);
    expect(later.markers[0].x).not.toBeCloseTo(start.markers[0].x, 0);
    expect(later.paths).toEqual(start.paths);
  });

  it("has the Moon near its own ring", () => {
    const { moon, rings } = buildFrame(
      week,
      NOON,
      // From straight above, where the rings are circles
      { yaw: 0, pitch: Math.PI / 2, zoom: 1 },
      DESKTOP
    );
    const [moonRing] = rings;
    const ringRadius = Math.hypot(
      moonRing.points[0].x - 442,
      moonRing.points[0].y - 400
    );

    // The Moon is 0.92 to 1.06 LD away, up to 5° from the plane
    const fromEarth = Math.hypot(moon.x - 442, moon.y - 400);
    expect(fromEarth / ringRadius).toBeGreaterThan(0.9);
    expect(fromEarth / ringRadius).toBeLessThan(1.08);
  });

  it("lights the side of Earth that faces the Sun", () => {
    // With the Sun to one side. In December it's in the direction of -y
    const camera = { ...LEVEL, yaw: Math.PI / 2 };
    const { earth, sun } = buildFrame(week, NOON, camera, DESKTOP);
    const towardsSun = (dot: { x: number; y: number }) =>
      (dot.x - earth.x) * (sun.x - earth.x) +
      (dot.y - earth.y) * (sun.y - earth.y);
    const average = (dots: typeof earth.dots) =>
      dots.reduce((sum, dot) => sum + dot.light, 0) / dots.length;

    expect(earth.dots.length).toBeGreaterThan(300);
    expect(
      average(earth.dots.filter((dot) => towardsSun(dot) > 0))
    ).toBeGreaterThan(
      average(earth.dots.filter((dot) => towardsSun(dot) < 0)) + 0.2
    );
  });

  describe("rings", () => {
    const labels = (size: typeof DESKTOP, camera = START_CAMERA) =>
      buildFrame(week, NOON, camera, size).rings.flatMap(({ label }) =>
        label ? [label.text] : []
      );

    it("are labelled in multiples of the Moon's distance", () => {
      expect(labels(DESKTOP)).toEqual([
        "Moon's distance",
        "5×",
        "20×",
        "60× the Moon's distance",
      ]);
    });

    it("have one label on phones", () => {
      expect(labels(PHONE)).toEqual(["20× the Moon's distance"]);
      expect(buildFrame(week, NOON, START_CAMERA, PHONE).rings).toHaveLength(4);
    });

    it("leave out a label that would cover another", () => {
      expect(labels(DESKTOP, LEVEL).length).toBeLessThan(4);
    });

    it.each([
      { from: "above", pitch: 0.5 },
      { from: "below", pitch: -0.5 },
    ])("have their labels clear of Earth, seen from $from", ({ pitch }) => {
      const { earth, rings } = buildFrame(
        week,
        NOON,
        { ...START_CAMERA, pitch },
        DESKTOP
      );
      const { y } = rings[0].label!;

      expect(Math.abs(y - earth.y)).toBeGreaterThan(earth.radius);
    });

    it("keep their labels in place while the scene turns", () => {
      const place = (camera: Camera) =>
        buildFrame(week, NOON, camera, DESKTOP).rings[2].label!;
      const turned = place({ ...START_CAMERA, yaw: 2 });

      expect(turned.x).toBeCloseTo(place(START_CAMERA).x);
      expect(turned.y).toBeCloseTo(place(START_CAMERA).y);
    });
  });

  it.each([
    ["desktop", DESKTOP],
    ["a phone", PHONE],
  ])("starts with every asteroid in view on %s, from any side", (_, size) => {
    for (let yaw = 0; yaw < Math.PI * 2; yaw += 0.2) {
      const { markers, sun } = buildFrame(
        week,
        NOON,
        { ...START_CAMERA, yaw },
        size
      );
      for (const { x, y } of [...markers, sun]) {
        expect(x).toBeGreaterThan(8);
        expect(x).toBeLessThan(size.width - 8);
        expect(y).toBeGreaterThan(8);
        expect(y).toBeLessThan(size.height - 8);
      }
    }
  });
});

describe("camera", () => {
  const inFront: [number, number, number] = [0, -20, 0];

  it("moves the near side with the finger", () => {
    const before = marker(LEVEL, inFront);
    const right = marker(turn(LEVEL, 50, 0), inFront);
    const down = marker(turn(LEVEL, 0, 50), inFront);

    expect(right.x).toBeGreaterThan(before.x);
    expect(down.y).toBeGreaterThan(before.y);
  });

  it("tilts to just short of straight up and down", () => {
    expect(turn(LEVEL, 0, 10_000).pitch).toBe(1.5);
    expect(turn(LEVEL, 0, -10_000).pitch).toBe(-1.5);
  });

  it("zooms around Earth, between 0.6 and 5", () => {
    const at: [number, number, number] = [20, 0, 0];
    const before = marker(LEVEL, at).x - 442;

    expect(marker(zoom(LEVEL, 2), at).x - 442).toBeCloseTo(before * 2);
    expect(zoom(LEVEL, 100).zoom).toBe(5);
    expect(zoom(LEVEL, 0.01).zoom).toBe(0.6);
  });
});
