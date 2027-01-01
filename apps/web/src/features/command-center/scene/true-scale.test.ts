import type { PathPoint } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { type SceneAsteroid, describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import {
  type TracedScene,
  buildFrame,
  traceScene,
  traceTrueScale,
} from "./build-frame";
import { type Camera, TRUE_SCALE_ZOOM, moveCamera, zoom } from "./camera";
import { findMarkersNear } from "./find-markers-near";

const SIZE = { width: 884, height: 800 };
const CENTER = { x: 442, y: 400 };
const LD = 384_400;
const content = describeScene(savedWeek);
/** From straight above, where nothing is nearer to the viewer */
const ABOVE: Camera = { yaw: 0, pitch: Math.PI / 2, zoom: 1 };

/** Moves evenly from one place to another over the week, in LD */
const straight = (from: number[], to: number[]): SceneAsteroid => {
  const seconds = content.minutes * 60;
  const velocity = to.map((value, i) => ((value - from[i]) * LD) / seconds);
  const at = (minute: number, place: number[]) =>
    [minute, ...place.map((v) => v * LD), ...velocity] as PathPoint;
  return {
    ...content.asteroids[0],
    designation: "2026 A",
    isClosest: false,
    points: [at(0, from), at(content.minutes, to)],
  };
};
const frameOf = (scene: TracedScene, camera = ABOVE, minute = 0) =>
  buildFrame(scene, minute, camera, SIZE, {
    selected: scene.asteroids[0].designation,
  });
const fromCenter = ({ x, y }: { x: number; y: number }) =>
  Math.hypot(x - CENTER.x, y - CENTER.y);

describe("true scale", () => {
  const asteroid = straight([-20, 10, 0], [20, 10, 0]);
  const week = { ...content, asteroids: [asteroid, ...content.asteroids] };
  const scene = traceTrueScale(week, "2026 A")!;

  it("draws a straight path straight, which the compressed scale bends", () => {
    /** How far the path's points are from a line between its ends */
    const bend = ({ paths }: ReturnType<typeof frameOf>) => {
      const points = paths.find((p) => p.designation === "2026 A")!.points;
      return Math.max(...points.map(({ y }) => Math.abs(y - points[0].y)));
    };

    expect(bend(frameOf(scene))).toBeLessThan(0.5);
    expect(
      bend(buildFrame(traceScene(week), 0, ABOVE, SIZE, { selected: "2026 A" }))
    ).toBeGreaterThan(30);
  });

  it("keeps distances in proportion", () => {
    const start = fromCenter(frameOf(scene).markers[0]);
    const middle = fromCenter(
      frameOf(scene, ABOVE, content.minutes / 2).markers[0]
    );
    const ring = fromCenter(frameOf(scene).rings[0].points[0]);

    expect(middle / start).toBeCloseTo(10 / Math.hypot(20, 10));
    expect(middle / ring).toBeCloseTo(10);
  });

  it.each(content.asteroids.map(({ designation }) => designation))(
    "has all of %s's week, Earth and the Moon in frame at first",
    (designation) => {
      for (const camera of [ABOVE, { yaw: 0.5, pitch: 0.5, zoom: 1 }]) {
        const { paths, moonPath, rings, markers } = frameOf(
          traceTrueScale(content, designation)!,
          camera
        );
        expect(markers).toHaveLength(1);
        for (const { x, y } of [
          ...paths[0].points,
          ...moonPath,
          ...rings[0].points,
        ]) {
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(SIZE.width);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(SIZE.height);
        }
      }
    }
  );

  it.each([0, 1, 2, 3, 4, 5, 6])(
    "stays clear of a panel from any side, such as yaw %i",
    (yaw) => {
      const { paths, moonPath } = buildFrame(
        traceTrueScale(content, "2026 YP")!,
        0,
        { yaw, pitch: 0.5, zoom: 1 },
        SIZE,
        {
          selected: "2026 YP",
          controls: { left: 36, right: 0, bottom: 50 },
          covered: { left: 36, right: 440, bottom: 50 },
        }
      );
      for (const { x } of [...paths[0].points, ...moonPath]) {
        expect(x).toBeGreaterThan(36);
        expect(x).toBeLessThan(SIZE.width - 440);
      }
    }
  );

  it("names Earth, and the Moon's ring once it's clear of Earth", () => {
    const labels = (designation: string, zoom = 1) => {
      const { earth, rings } = frameOf(
        traceTrueScale(content, designation)!,
        { yaw: 0.5, pitch: 0.5, zoom }
      );
      return [earth.label?.text, rings[0].label?.text];
    };

    expect(labels("2026 YP")).toEqual(["Earth", "Moon's distance"]);
    expect(labels("2026 VX3")).toEqual(["Earth", undefined]);
    expect(frameOf(traceScene(content)).earth.label).toBeNull();
  });

  it("brings the asteroid to the middle while it zooms in", () => {
    const distances = [1, 2, 5, 20].map((zoom) => {
      const { markers, earth } = frameOf(scene, { ...ABOVE, zoom });
      return { asteroid: fromCenter(markers[0]), earth: fromCenter(earth) };
    });

    const away = distances.map(({ asteroid }) => asteroid);
    expect(away).toEqual([...away].sort((a, b) => b - a));
    expect(away.at(-1)).toBeLessThan(20);
    expect(distances[0].earth).toBe(0);
    expect(distances.at(-1)!.earth).toBeGreaterThan(SIZE.width);
  });

  it("always draws Earth and the Moon larger than life", () => {
    const near = traceTrueScale(content, "2026 YP")!;
    for (const zoom of [1, 5, 10, 40]) {
      const camera = { ...ABOVE, zoom };
      const { earth, moon, rings } = frameOf(near, camera);
      const { x, y } = rings[0].points[0];
      // Measured against the ring, which is 384,400 km from Earth
      const ring = Math.hypot(x - earth.x, y - earth.y);

      expect(earth.radius / ring).toBeGreaterThan((6371 / LD) * 1.5);
      expect(moon.radius / ring).toBeGreaterThan((1737 / LD) * 1.5);
    }
    // Small enough at first to tell the Moon from Earth
    expect(frameOf(near).earth.radius).toBe(6);
  });

  it("changes from the compressed scale without a jump", () => {
    const compressed = buildFrame(traceScene(week), 0, ABOVE, SIZE, {
      selected: "2026 A",
    });
    const start = frameOf(traceTrueScale(week, "2026 A", 0)!);
    const between = frameOf(traceTrueScale(week, "2026 A", 0.5)!);

    expect(start.markers[0].x).toBeCloseTo(compressed.markers[0].x);
    expect(start.earth.radius).toBeCloseTo(compressed.earth.radius);
    const radii = [start, between, frameOf(scene)].map((f) => f.earth.radius);
    expect(radii).toEqual([...radii].sort((a, b) => b - a));
  });

  it("finds the asteroid with a tap when it's in front of Earth", () => {
    const ahead = { ...week, asteroids: [straight([0, 0, 1], [0, 0, 1])] };
    const frame = frameOf(traceTrueScale(ahead, "2026 A")!);

    expect(findMarkersNear(frame, frame.markers[0])).toHaveLength(1);
  });

  it("is null for an asteroid that the scene doesn't have", () => {
    expect(traceTrueScale(content, "2026 A")).toBeNull();
  });

  it("zooms further, in larger steps", () => {
    expect(zoom(ABOVE, 1000, TRUE_SCALE_ZOOM).zoom).toBe(40);
    expect(zoom(ABOVE, 1000).zoom).toBe(5);
    expect(moveCamera(ABOVE, "zoom-in", TRUE_SCALE_ZOOM).zoom).toBe(1.6);
  });
});
