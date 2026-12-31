import { positionAt } from "@neo-monitor/orbit-math";

import {
  type SceneAsteroid,
  type SceneContent,
  sunDirectionAt,
} from "@/lib/transformers";

import type { Camera } from "./camera";
import { LAND, toEarthDirection } from "./earth";
import {
  type ScenePosition,
  compress,
  toSceneAxes,
  toScenePosition,
} from "./scale";
import { tracePath } from "./trace-path";

/** In CSS pixels */
export interface Size {
  width: number;
  height: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Something at one place in the scene */
export interface Body extends ScreenPoint {
  /** From -1, at the far side, to 1 */
  depth: number;
  /** Larger when nearer to the viewer. 1 beside Earth */
  scale: number;
}

export interface Marker extends Body {
  designation: string;
  kind: SceneAsteroid["kind"];
  /** Straight above or below it, in the plane of Earth's orbit */
  foot: ScreenPoint;
}

export interface Ring {
  lunarDistances: number;
  points: ScreenPoint[];
  label: (ScreenPoint & { text: string }) | null;
}

/** Everything to draw, in screen positions */
export interface Frame {
  size: Size;
  zoom: number;
  rings: Ring[];
  moonPath: ScreenPoint[];
  paths: (Pick<Marker, "designation" | "kind"> & { points: ScreenPoint[] })[];
  earth: ScreenPoint & {
    radius: number;
    /** Land on the side facing the viewer. `light` is from 0, at night, to 1 */
    dots: (ScreenPoint & { depth: number; light: number })[];
  };
  moon: Body;
  sun: Body;
  markers: Marker[];
}

/** The scene's content, with its paths ready to draw at any time and angle */
export interface TracedScene {
  content: SceneContent;
  moonPath: ScenePosition[];
  asteroids: (SceneAsteroid & { path: ScenePosition[] })[];
}

const RINGS = [
  { lunarDistances: 1, label: "Moon's distance" },
  { lunarDistances: 5, label: "5×" },
  { lunarDistances: 20, label: "20×", labelOnPhones: "20× the Moon's distance" },
  { lunarDistances: 60, label: "60× the Moon's distance" },
];
const RING_POINTS = 96;
/** Narrower scenes have room for one label */
const LABELS_MIN_WIDTH = 600;
/** The labels' font size, and the width of its letters */
export const LABEL_SIZE = 12;
const LETTER_WIDTH = 7.2;

/** How far the viewer is from Earth. The edge of the scene is 1 away */
const VIEW_DISTANCE = 3.4;
/** What is nearer looks larger, so the edge of the scene goes past its radius */
const EDGE = 1 / Math.sqrt(1 - 1 / VIEW_DISTANCE ** 2);
/** Room for the markers and labels at the edge */
const MARGIN = 20;
/** Larger than life: at this scale Earth would be under a tenth of this */
const EARTH_RADIUS = 0.062;

const MINUTE_MS = 60_000;

/** Slow, so call it once for each new content and not for each frame */
export const traceScene = (content: SceneContent): TracedScene => ({
  content,
  moonPath: tracePath(content.moon, content.minutes),
  asteroids: content.asteroids.map((asteroid) => ({
    ...asteroid,
    path: tracePath(asteroid.points, content.minutes),
  })),
});

/** Works out where everything is on the screen, at a time and from an angle */
export const buildFrame = (
  { content, moonPath, asteroids }: TracedScene,
  minute: number,
  camera: Camera,
  size: Size
): Frame => {
  const rotate = createRotation(camera);
  const radius =
    Math.max(0, Math.min(size.width, size.height) / 2 - MARGIN) / EDGE;
  const center = { x: size.width / 2, y: size.height / 2 };

  const project = (position: ScenePosition): Body => {
    const [x, y, depth] = rotate(position);
    const scale = VIEW_DISTANCE / (VIEW_DISTANCE - depth);
    const pixels = radius * camera.zoom * scale;
    return { x: center.x + x * pixels, y: center.y - y * pixels, depth, scale };
  };
  const projectAll = (positions: ScenePosition[]): ScreenPoint[] =>
    positions.map((position) => {
      const { x, y } = project(position);
      return { x, y };
    });

  const sun = toSceneAxes(sunDirectionAt(content.sun, minute));
  const earthRadius = EARTH_RADIUS * radius * camera.zoom;
  const time = Date.parse(content.start) + minute * MINUTE_MS;

  return {
    size,
    zoom: camera.zoom,
    rings: buildRings(camera, size, project),
    moonPath: projectAll(moonPath),
    paths: asteroids.map(({ designation, kind, path }) => ({
      designation,
      kind,
      points: projectAll(path),
    })),
    earth: {
      ...center,
      radius: earthRadius,
      dots: LAND.flatMap((place) => {
        const direction = toEarthDirection(place, time);
        const [x, y, depth] = rotate(direction);
        if (depth <= 0) return [];
        return [
          {
            x: center.x + x * earthRadius,
            y: center.y - y * earthRadius,
            depth,
            light: Math.max(0, dot(direction, sun)),
          },
        ];
      }),
    },
    moon: project(toScenePosition(positionAt(content.moon, minute))),
    // At the edge of the scene. Only its direction is real, not its distance
    sun: project(sun),
    markers: asteroids.map(({ designation, kind, points }) => {
      const position = toScenePosition(positionAt(points, minute));
      const { x, y } = project([position[0], 0, position[2]]);
      return { designation, kind, ...project(position), foot: { x, y } };
    }),
  };
};

const dot = (a: ScenePosition, b: ScenePosition) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Turns the scene to the viewer: x to the right, y up and z towards them */
const createRotation = ({ yaw, pitch }: Camera) => {
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)];
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)];

  return ([x, y, z]: ScenePosition): ScenePosition => {
    const towards = z * cosYaw - x * sinYaw;
    return [
      x * cosYaw + z * sinYaw,
      y * cosPitch - towards * sinPitch,
      y * sinPitch + towards * cosPitch,
    ];
  };
};

const buildRings = (
  camera: Camera,
  size: Size,
  project: (position: ScenePosition) => Body
): Ring[] => {
  const isNarrow = size.width < LABELS_MIN_WIDTH;
  const placed: { left: number; right: number; y: number }[] = [];

  /** `angle` is from the point nearest to the viewer */
  const pointAt = (lunarDistances: number, angle: number): ScreenPoint => {
    const distance = compress(lunarDistances);
    const { x, y } = project([
      distance * Math.sin(angle - camera.yaw),
      0,
      distance * Math.cos(angle - camera.yaw),
    ]);
    return { x, y };
  };

  /** Outside the ring, at the front on phones and at the front left elsewhere */
  const placeLabel = (lunarDistances: number, text: string) => {
    const point = pointAt(lunarDistances, isNarrow ? 0 : -Math.PI / 4);
    // Seen from below, the front of the ring is above Earth
    const y = camera.pitch < 0 ? point.y - 6 : point.y + LABEL_SIZE + 2;
    const halfWidth = (text.length * LETTER_WIDTH) / 2 + 4;
    const left = point.x - halfWidth;
    const right = point.x + halfWidth;
    const isCovering = placed.some(
      (other) =>
        left < other.right &&
        other.left < right &&
        Math.abs(y - other.y) < LABEL_SIZE + 2
    );
    if (isCovering) return null;
    placed.push({ left, right, y });
    return { text, x: point.x, y };
  };

  return RINGS.map(({ lunarDistances, label, labelOnPhones }) => {
    const text = isNarrow ? labelOnPhones : label;
    return {
      lunarDistances,
      points: Array.from({ length: RING_POINTS + 1 }, (_, i) =>
        pointAt(lunarDistances, (i / RING_POINTS) * 2 * Math.PI)
      ),
      label: text ? placeLabel(lunarDistances, text) : null,
    };
  });
};
