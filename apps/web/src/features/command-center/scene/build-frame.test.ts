import type { PathPoint } from "@neo-monitor/api-contract";
import { describe, expect, it } from "vitest";

import { type SceneAsteroid, describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { NO_EDGES, buildFrame, traceScene } from "./build-frame";
import { type Camera, START_CAMERA, turn, zoom } from "./camera";
import { faceAsteroid } from "./face-asteroid";
import { findMarkersNear } from "./find-markers-near";

const DESKTOP = { width: 884, height: 800 };
const PHONE = { width: 390, height: 640 };
const LD = 384_400;
const NOON = 12 * 60;

const week = traceScene(describeScene(savedWeek));

/** From the side, level with the plane of Earth's orbit */
const LEVEL: Camera = { yaw: 0, pitch: 0, zoom: 1 };

type Place = [x: number, y: number, z: number];

/** An asteroid that stays in one place, in LD */
const asteroidAt = (
  [x, y, z]: Place,
  facts: Partial<SceneAsteroid> = {}
): SceneAsteroid => ({
  designation: "2026 A",
  name: "2026 A",
  missDistance: { ld: "20.0 LD", au: "0.0514 AU" },
  kind: "other",
  isClosest: false,
  isUncertain: false,
  uncertainty: null,
  isFarOut: false,
  label: null,
  points: [[0, x * LD, y * LD, z * LD, 0, 0, 0]] as PathPoint[],
  ...facts,
});

/** The saved week's Moon and Sun, with these asteroids */
const sceneWith = (...asteroids: SceneAsteroid[]) =>
  traceScene({ ...describeScene(savedWeek), asteroids });

const marker = (camera: Camera, at: Place) =>
  buildFrame(sceneWith(asteroidAt(at)), 0, camera, DESKTOP).markers[0];

describe("buildFrame", () => {
  it("has Earth in the center, and a marker and a path for every asteroid", () => {
    const frame = buildFrame(week, NOON, START_CAMERA, DESKTOP);

    expect(frame.earth).toMatchObject({ x: 442, y: 400 });
    expect(frame.markers).toHaveLength(34);
    expect(frame.markers.filter(({ kind }) => kind === "pha")).toHaveLength(2);
    // 16 are far out
    expect(frame.paths).toHaveLength(18);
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

    expect(foot!.x).toBeCloseTo(x, 0);
    expect(foot!.y).toBeCloseTo(400);
    expect(y).toBeLessThan(foot!.y);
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
      // So small that the rings are close together
      expect(labels({ width: 610, height: 120 }, LEVEL).length).toBeLessThan(4);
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

    it("leave out a label that the edge or a panel would cut off", () => {
      const { rings } = buildFrame(week, NOON, START_CAMERA, DESKTOP, {
        covered: { left: 0, right: 440, bottom: 0 },
      });
      expect(rings.map(({ label }) => label?.text)).not.toContain(
        "60× the Moon's distance"
      );
      expect(rings[0].label?.text).toBe("Moon's distance");
    });

    it("keep their labels in place while the scene turns", () => {
      const place = (camera: Camera) =>
        buildFrame(week, NOON, camera, DESKTOP).rings[2].label!;
      const turned = place({ ...START_CAMERA, yaw: 2 });

      expect(turned.x).toBeCloseTo(place(START_CAMERA).x);
      expect(turned.y).toBeCloseTo(place(START_CAMERA).y);
    });
  });

  describe("a far-out asteroid", () => {
    const show = (selected: string | null) => {
      const { markers, paths } = buildFrame(week, NOON, START_CAMERA, DESKTOP, {
        selected,
      });
      const isIt = (a: { designation: string }) => a.designation === "2001 YO2";
      return { marker: markers.find(isIt)!, path: paths.find(isIt) };
    };

    it("has no path or drop line", () => {
      const { marker, path } = show(null);
      expect(marker).toMatchObject({ isFarOut: true, foot: null, label: null });
      expect(path).toBeUndefined();
    });

    it("looks like any other once it's selected", () => {
      const { marker, path } = show("2001 YO2");
      expect(marker).toMatchObject({ isFarOut: false, isSelected: true });
      expect(marker.foot).not.toBeNull();
      expect(marker.label?.text).toBe("2001 YO2");
      expect(path?.isSelected).toBe(true);
    });
  });

  it("marks uncertain asteroids, and their paths", () => {
    const { markers, paths } = buildFrame(week, NOON, START_CAMERA, DESKTOP);
    const uncertain = (items: { designation: string; isUncertain: boolean }[]) =>
      items.filter((a) => a.isUncertain).map((a) => a.designation);

    expect(uncertain(markers)).toHaveLength(7);
    // The other six are far out
    expect(uncertain(paths)).toEqual(["2021 PF7"]);
  });

  it("draws the selected path last, over the others", () => {
    const { paths } = buildFrame(week, NOON, START_CAMERA, DESKTOP, {
      selected: "2026 YP",
    });
    expect(paths.at(-1)!.designation).toBe("2026 YP");
  });

  describe("behind Earth", () => {
    const behind = asteroidAt([0, 0.2, 0]);
    const order = (asteroid: SceneAsteroid, selected: string | null = null) =>
      buildFrame(sceneWith(asteroid), 0, LEVEL, DESKTOP, { selected })
        .markers[0].order;

    // Earth's own is 0, and markers come after it
    it("hides an asteroid", () => {
      expect(order(behind)).toBeLessThan(0);
    });

    it("never hides the closest or the selected asteroid", () => {
      expect(order({ ...behind, isClosest: true })).toBe(0);
      expect(order(behind, "2026 A")).toBe(0);
    });
  });

  describe("beside a panel", () => {
    const covered = { left: 0, right: 440, bottom: 100 };

    it("centers Earth in the space that's left, at the same size", () => {
      const open = buildFrame(week, NOON, START_CAMERA, DESKTOP);
      const { earth } = buildFrame(week, NOON, START_CAMERA, DESKTOP, {
        covered,
      });

      expect(earth).toMatchObject({ x: 222, y: 350, radius: open.earth.radius });
    });
  });

  describe("beside the controls", () => {
    it.each([
      { layout: "desktop", size: DESKTOP, controls: { left: 36, right: 0, bottom: 48 } },
      { layout: "a phone", size: PHONE, controls: { left: 0, right: 0, bottom: 64 } },
      // 1100px wide and not tall, and a small phone
      { layout: "a small window", size: { width: 704, height: 400 }, controls: { left: 76, right: 0, bottom: 48 } },
      { layout: "a phone held sideways", size: { width: 844, height: 187 }, controls: { left: 0, right: 0, bottom: 48 } },
      { layout: "a small phone", size: { width: 320, height: 420 }, controls: { left: 0, right: 0, bottom: 80 } },
    ])(
      "fits every asteroid through a whole turn, on any time of the first day, on $layout",
      ({ size, controls }) => {
        const room = { left: 1e9, right: 1e9, top: 1e9, bottom: 1e9 };
        for (const minute of [0, NOON, 24 * 60 - 1]) {
          for (let degrees = 0; degrees < 360; degrees += 2) {
            const yaw = (degrees * Math.PI) / 180;
            const camera = { ...START_CAMERA, yaw };
            const { markers } = buildFrame(week, minute, camera, size, { controls });
            for (const { x, y } of markers) {
              room.left = Math.min(room.left, x - controls.left);
              room.right = Math.min(room.right, size.width - x);
              room.top = Math.min(room.top, y);
              room.bottom = Math.min(room.bottom, size.height - controls.bottom - y);
            }
          }
        }
        // The brackets around the closest reach 14px, times its scale
        expect(Math.min(...Object.values(room))).toBeGreaterThan(18);
      }
    );
  });

  describe("asteroid labels", () => {
    const texts = (selected: string | null, size = DESKTOP) =>
      buildFrame(week, NOON, START_CAMERA, size, { selected })
        .markers.flatMap(({ label }) => (label ? [label.text] : []))
        .sort();
    const ALWAYS = ["2026 VX3", "5693 (1993 EA)", "Closest this week · 2026 YP"];

    it.each([
      ["desktop", DESKTOP],
      ["a phone", PHONE],
    ])("name the closest, PHAs and the selected on %s", (_, size) => {
      expect(texts(null, size)).toEqual(ALWAYS);
      expect(texts("2026 XO9", size)).toEqual(
        [...ALWAYS, "2026 XO9"].sort()
      );
      // One that already has a label keeps it
      expect(texts("2026 YP", size)).toEqual(ALWAYS);
    });

    it.each([
      ["desktop", DESKTOP],
      ["a phone", PHONE],
    ])("stay in the scene and clear of others on %s, from any side", (_, size) => {
      for (let yaw = 0; yaw < Math.PI * 2; yaw += 0.2) {
        const { markers, rings } = buildFrame(
          week,
          NOON,
          { ...START_CAMERA, yaw },
          size
        );
        const labels = [...markers, ...rings].flatMap(({ label }) => label ?? []);
        for (const [i, a] of labels.entries()) {
          const width = (text: string) => text.length * 7.2;
          expect(a.x - width(a.text) / 2).toBeGreaterThanOrEqual(0);
          expect(a.x + width(a.text) / 2).toBeLessThanOrEqual(size.width);
          for (const b of labels.slice(i + 1)) {
            const isCovering =
              Math.abs(a.x - b.x) < (width(a.text) + width(b.text)) / 2 &&
              Math.abs(a.y - b.y) < 12;
            expect(isCovering, `${a.text} and ${b.text}`).toBe(false);
          }
        }
      }
    });

    it("name every PHA, even where there is no room", () => {
      const phas = Array.from({ length: 6 }, (_, i) =>
        asteroidAt([20, 0, 0], {
          designation: `2026 A${i}`,
          kind: "pha",
          label: `2026 A${i}`,
        })
      );
      const { markers } = buildFrame(sceneWith(...phas), 0, LEVEL, DESKTOP);
      expect(markers.every(({ label }) => label !== null)).toBe(true);
    });

    it("are kept in a scene that is narrower than the text", () => {
      const label = "Closest this week · 2026 A";
      const closest = asteroidAt([5, 0, 0], { isClosest: true, label });
      const size = { width: 120, height: 120 };
      const { markers } = buildFrame(sceneWith(closest), 0, LEVEL, size);
      expect(markers[0].label?.text).toBe(label);
    });

    it("move a ring's label to the back when they need its place", () => {
      // At the 20× ring's front, where its label is
      const front = asteroidAt([0, -20, 0], { isClosest: true, label: "2026 A" });
      const camera = { ...LEVEL, pitch: 0.5 };
      const ringLabel = (...asteroids: SceneAsteroid[]) =>
        buildFrame(sceneWith(...asteroids), 0, camera, PHONE).rings[2].label!;

      expect(ringLabel().y).toBeGreaterThan(320);
      expect(ringLabel(front).y).toBeLessThan(320);
      expect(ringLabel(front).text).toBe("20× the Moon's distance");
    });

    it("go with a marker that is out of view", () => {
      const pha = asteroidAt([60, 0, 0], { kind: "pha", label: "2026 A" });
      const camera = { ...LEVEL, zoom: 5 };
      const [marker] = buildFrame(sceneWith(pha), 0, camera, DESKTOP).markers;
      expect(marker.label).toBeNull();
    });

    it("go with a marker that a panel covers", () => {
      const pha = asteroidAt([60, 0, 0], { kind: "pha", label: "2026 A" });
      const label = (right: number) =>
        buildFrame(sceneWith(pha), 0, LEVEL, DESKTOP, {
          covered: { left: 0, right, bottom: 0 },
        }).markers[0].label;
      expect(label(0)).not.toBeNull();
      expect(label(440)).toBeNull();
    });

    it("stay clear of Earth and the circle, whatever is selected", () => {
      for (const { designation } of week.content.asteroids) {
        const covered = { left: 0, right: 0, bottom: 320 };
        const minute = 1060;
        const camera = faceAsteroid(
          week,
          designation,
          minute,
          START_CAMERA,
          { size: PHONE, controls: NO_EDGES, covered }
        )!;
        const { markers, rings, earth } = buildFrame(week, minute, camera, PHONE, {
          selected: designation,
          covered,
        });
        const { x, y, scale } = markers.find((m) => m.isSelected)!;
        const isOver = (
          label: { text: string; x: number; y: number },
          center: { x: number; y: number },
          radius: number
        ) =>
          // The text is from its baseline up
          Math.abs(label.x - center.x) - label.text.length * 3.6 < radius &&
          label.y > center.y - radius &&
          label.y - 9 < center.y + radius;
        for (const { label } of markers) {
          if (!label) continue;
          const name = `${label.text}, over Earth with ${designation} selected`;
          expect(isOver(label, earth, earth.radius), name).toBe(false);
        }
        for (const { label } of [...markers, ...rings]) {
          if (!label) continue;
          const name = `${label.text}, with ${designation} selected`;
          expect(isOver(label, { x, y }, 11 * scale), name).toBe(false);
        }
      }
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

describe("faceAsteroid", () => {
  const ALL_OPEN = { size: DESKTOP, controls: NO_EDGES, covered: NO_EDGES };
  const DRAWER = { left: 0, right: 440, bottom: 0 };
  const HALF_SHEET = { left: 0, right: 0, bottom: 320 };

  it.each([
    ["on desktop", DESKTOP, DRAWER, 1],
    ["on a phone", PHONE, HALF_SHEET, 1],
    ["when zoomed in", PHONE, HALF_SHEET, 5],
  ])(
    "brings each to the near side, beside Earth and clear of the panel, %s",
    (_, size, covered, zoom) => {
      const start = { ...START_CAMERA, zoom };
      const open = {
        width: size.width - covered.right,
        height: size.height - covered.bottom,
      };
      for (const { designation } of week.content.asteroids) {
        const camera = faceAsteroid(week, designation, NOON, start, {
          size,
          controls: NO_EDGES,
          covered,
        });
        const { markers, earth } = buildFrame(week, NOON, camera!, size, {
          selected: designation,
          covered,
        });
        const { x, y, depth } = markers.find(
          (m) => m.designation === designation
        )!;

        expect(depth).toBeGreaterThan(0);
        expect(x).toBeGreaterThan(20);
        expect(x).toBeLessThan(open.width - 20);
        expect(y).toBeGreaterThan(20);
        expect(y).toBeLessThan(open.height - 20);
        expect(camera!.zoom).toBe(zoom);
        // In front of Earth, its distance couldn't be seen
        if (zoom === 1) {
          expect(Math.hypot(x - earth.x, y - earth.y)).toBeGreaterThan(
            earth.radius
          );
        }
      }
    }
  );

  it("goes the short way round", () => {
    for (let yaw = -10; yaw < 10; yaw += 0.7) {
      const start = { ...START_CAMERA, yaw };
      const camera = faceAsteroid(week, "5693", NOON, start, ALL_OPEN)!;
      expect(Math.abs(camera.yaw - yaw)).toBeLessThanOrEqual(Math.PI);
    }
  });

  it("keeps the tilt when the asteroid can be seen from it", () => {
    const scene = sceneWith(asteroidAt([20, 0, 0]));
    const start = { ...START_CAMERA, pitch: 0.4 };
    const face = (from: Camera) =>
      faceAsteroid(scene, "2026 A", 0, from, ALL_OPEN)!;

    expect(face(start).pitch).toBe(0.4);
    expect(face({ ...start, pitch: 1.4 }).pitch).toBeLessThan(0.7);
  });

  it("can face an asteroid straight above Earth", () => {
    const scene = sceneWith(asteroidAt([0, 0, 20]));
    const camera = faceAsteroid(scene, "2026 A", 0, LEVEL, ALL_OPEN)!;
    expect(buildFrame(scene, 0, camera, DESKTOP).markers[0].depth).toBeGreaterThan(0);
  });

  it("does nothing for one that isn't drawn", () => {
    expect(
      faceAsteroid(week, "2026 ZZ", NOON, START_CAMERA, ALL_OPEN)
    ).toBeNull();
  });
});

describe("findMarkersNear", () => {
  const far = asteroidAt([20, 0, 0], { designation: "2026 A" });
  const frame = buildFrame(sceneWith(far), 0, LEVEL, DESKTOP);
  const { x, y } = frame.markers[0];
  const find = (dx: number) =>
    findMarkersNear(frame, { x: x + dx, y }).map((m) => m.designation);

  it("finds an asteroid within 24px", () => {
    expect(find(24)).toEqual(["2026 A"]);
    expect(find(24.1)).toEqual([]);
  });

  it("has the nearest first", () => {
    const near = asteroidAt([21, 0, 0], { designation: "2026 B" });
    const both = buildFrame(sceneWith(far, near), 0, LEVEL, DESKTOP);
    expect(
      findMarkersNear(both, both.markers[1]).map((m) => m.designation)
    ).toEqual(["2026 B", "2026 A"]);
  });

  it("leaves out one that Earth hides", () => {
    const behind = asteroidAt([0, 0.2, 0]);
    const find = (asteroid: SceneAsteroid) => {
      const frame = buildFrame(sceneWith(asteroid), 0, LEVEL, DESKTOP);
      return findMarkersNear(frame, frame.earth);
    };
    expect(find(behind)).toHaveLength(0);
    expect(find({ ...behind, isClosest: true })).toHaveLength(1);
    // In front of it
    expect(find(asteroidAt([0, -0.2, 0]))).toHaveLength(1);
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
