import { positionAt } from "@neo-monitor/orbit-math";

import {
  type SceneAsteroid,
  type SceneContent,
  sunDirectionAt,
} from "@/lib/transformers";
import { KM_PER_LD } from "@/lib/units";

import { type Camera, TRUE_SCALE_ZOOM } from "./camera";
import { LAND, toEarthDirection } from "./earth";
import {
  BRACKET_REACH,
  type Box,
  LABEL_SIZE,
  type Label,
  boxOf,
  isInside,
  isOverlapping,
  placeLabels,
  squareAround,
} from "./place-labels";
import {
  type Scale,
  type ScenePosition,
  compress,
  mixScales,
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

/** What decides how an asteroid's marker and path look */
interface AsteroidLook extends Pick<
  SceneAsteroid,
  "designation" | "kind" | "isUncertain"
> {
  isSelected: boolean;
}

export interface Marker extends Body, AsteroidLook {
  isClosest: boolean;
  /** Never the selected asteroid */
  isFarOut: boolean;
  /** Straight above or below it, in the plane of Earth's orbit. `null` when far out */
  foot: ScreenPoint | null;
  /** Higher is drawn over lower. Earth is its `depth`, and is drawn before markers at that depth */
  order: number;
  label: Label | null;
}

export interface Ring {
  lunarDistances: number;
  points: ScreenPoint[];
  label: Label | null;
}

/** Everything to draw, in screen positions */
export interface Frame {
  size: Size;
  zoom: number;
  rings: Ring[];
  moonPath: ScreenPoint[];
  /** Without those that are far out. The selected one is last */
  paths: (AsteroidLook & { points: ScreenPoint[] })[];
  earth: ScreenPoint & {
    /** As that of a `Body` */
    depth: number;
    radius: number;
    /** Only at true scale, where it's too small to recognize */
    label: Label | null;
    /** Land on the side facing the viewer. `light` is from 0, at night, to 1 */
    dots: (ScreenPoint & { depth: number; light: number })[];
  };
  moon: Body & { radius: number };
  sun: Body & { label: Label };
  markers: Marker[];
}

/** How far a panel reaches in from the right and bottom edges, in CSS pixels */
export interface Covered {
  right: number;
  bottom: number;
}

export const NOT_COVERED: Covered = { right: 0, bottom: 0 };

/** How far the controls or a panel reach into the scene from its edges */
export interface Edges extends Covered {
  left: number;
}

export const NO_EDGES: Edges = { left: 0, ...NOT_COVERED };

/** The scene's size, and what is over it */
export interface Layout {
  size: Size;
  /** What the controls take. The whole scene fits beside them */
  controls: Edges;
  /** What the controls and a panel take. Earth is in the middle of the rest */
  covered: Edges;
}

interface FrameOptions extends Partial<Omit<Layout, "size">> {
  /** A designation */
  selected?: string | null;
}

/** The scene's content, with its paths ready to draw at any time and angle */
export interface TracedScene {
  content: SceneContent;
  scale: Scale;
  /** From 0, in the compressed view, to 1, at true scale */
  trueShare: number;
  moonPath: ScenePosition[];
  asteroids: (SceneAsteroid & { path: ScenePosition[] })[];
}

interface RingLook {
  lunarDistances: number;
  label: string;
  labelOnPhones?: string;
}
const MOON_RING: RingLook = { lunarDistances: 1, label: "Moon's distance" };
/** By itself, it has room for its label on phones too */
const TRUE_SCALE_RINGS: RingLook[] = [
  { ...MOON_RING, labelOnPhones: MOON_RING.label },
];
const RINGS: RingLook[] = [
  MOON_RING,
  { lunarDistances: 5, label: "5×" },
  { lunarDistances: 20, label: "20×", labelOnPhones: "20× the Moon's distance" },
  { lunarDistances: 60, label: "60× the Moon's distance" },
];
const RING_POINTS = 96;
/** Narrower scenes have room for one label */
const LABELS_MIN_WIDTH = 600;
/** Under the Sun's marker */
const SUN_LABEL_OFFSET = 22;

/** How far the viewer is from Earth. The edge of the scene is 1 away */
export const VIEW_DISTANCE = 3.4;
/** What is nearer looks larger, so the edge of the scene goes past its radius */
const EDGE = 1 / Math.sqrt(1 - 1 / VIEW_DISTANCE ** 2);
/** Room for the markers and labels at the edge */
const MARGIN = 20;
/** Larger than life: at this scale Earth would be under a tenth of this */
const EARTH_RADIUS = 0.062;
/** In pixels, until it's zoomed in. Small, as the Moon can be very close to Earth */
const TRUE_SCALE_EARTH_PX = 6;
/** The smallest ring with a label. Under this it would look like Earth's */
const LABELLED_RING_PX = 30;
const MOON_PX = 4;
const TRUE_SCALE_MOON_PX = 2.5;
/** At least this much larger than life, or the scale note would be wrong */
const MIN_ENLARGED = 2;
const EARTH_KM = 6371;
const MOON_KM = 1737;

const MINUTE_MS = 60_000;
/** In minutes */
const HOUR = 60;

/** Slow, so call it once for each new content and not for each frame */
export const traceScene = (content: SceneContent): TracedScene => ({
  content,
  scale: compress,
  trueShare: 0,
  moonPath: tracePath(content.moon, content.minutes),
  asteroids: content.asteroids.map((asteroid) => ({
    ...asteroid,
    path: tracePath(asteroid.points, content.minutes),
  })),
});

/** From one value in the compressed view to another at true scale */
const mix = (compressed: number, atTrueScale: number, share: number) =>
  compressed + (atTrueScale - compressed) * share;

/**
 * One asteroid with Earth and the Moon, on the way from compressed to true scale.
 * The furthest of its path, the Moon and its ring is at the edge of the scene.
 *
 * @param share - From 0, compressed, to 1, true
 * @returns `null` when the scene doesn't have the asteroid
 */
export const traceTrueScale = (
  content: SceneContent,
  designation: string,
  share = 1
): TracedScene | null => {
  const asteroid = content.asteroids.find((a) => a.designation === designation);
  if (!asteroid) return null;

  const distances = [asteroid.points, content.moon].flatMap((points) =>
    Array.from({ length: content.minutes / HOUR + 1 }, (_, hour) => {
      const position = positionAt(points, hour * HOUR);
      return Math.hypot(...position) / KM_PER_LD;
    })
  );
  const reach = Math.max(1, ...distances);

  const scale = mixScales(reach, share);
  const trace = (points: SceneAsteroid["points"]) =>
    tracePath(
      points,
      content.minutes,
      scale,
      // Until it arrives, every frame has a new one and nothing is zoomed in
      share === 1 ? TRUE_SCALE_ZOOM.max : 1
    );
  return {
    content,
    scale,
    trueShare: share,
    moonPath: trace(content.moon),
    asteroids: [{ ...asteroid, path: trace(asteroid.points) }],
  };
};

/**
 * What is in the middle of the scene. In the compressed view it's Earth. At true
 * scale it moves to the asteroid while zooming in, so the asteroid comes to the
 * middle as everything grows.
 */
const findFocus = (
  { asteroids: [asteroid], scale, trueShare }: TracedScene,
  minute: number,
  zoom: number
): ScenePosition => {
  if (trueShare === 0 || zoom <= 1) return [0, 0, 0];
  const share = (1 - 1 / zoom ** 2) * trueShare;
  const [x, y, z] = toScenePosition(positionAt(asteroid.points, minute), scale);
  return [x * share, y * share, z * share];
};

/** The scene's radius in pixels, before zooming. A panel doesn't change it */
export const getRadius = (size: Size, controls: Edges) => {
  const { left, right, bottom } = getOpenPart(size, controls);
  return Math.max(0, Math.min(right - left, bottom) / 2 - MARGIN) / EDGE;
};

/** The part of the scene that nothing covers */
export const getOpenPart = (size: Size, covered: Edges): Box => ({
  left: covered.left,
  right: Math.max(covered.left, size.width - covered.right),
  top: 0,
  bottom: Math.max(0, size.height - covered.bottom),
});

/** Works out where everything is on the screen, at a time and from an angle */
export const buildFrame = (
  scene: TracedScene,
  minute: number,
  camera: Camera,
  size: Size,
  {
    selected = null,
    controls = NO_EDGES,
    covered = controls,
  }: FrameOptions = {}
): Frame => {
  const { content, scale, trueShare, moonPath, asteroids } = scene;
  const isCompressed = trueShare === 0;
  const rotate = createRotation(camera);
  // At true scale the whole path fits beside a panel too
  const radius = mix(
    getRadius(size, controls),
    getRadius(size, covered),
    trueShare
  );
  const open = getOpenPart(size, covered);
  const center = { x: (open.left + open.right) / 2, y: open.bottom / 2 };

  const focus = findFocus(scene, minute, camera.zoom);
  const project = (position: ScenePosition): Body => {
    const [x, y, depth] = rotate([
      position[0] - focus[0],
      position[1] - focus[1],
      position[2] - focus[2],
    ]);
    const perspective = VIEW_DISTANCE / (VIEW_DISTANCE - depth);
    const pixels = radius * camera.zoom * perspective;
    return {
      x: center.x + x * pixels,
      y: center.y - y * pixels,
      depth,
      scale: perspective,
    };
  };
  const projectAll = (positions: ScenePosition[]): ScreenPoint[] =>
    positions.map((position) => {
      const { x, y } = project(position);
      return { x, y };
    });

  const sunDirection = toSceneAxes(sunDirectionAt(content.sun, minute));
  // At the edge of the scene. Only its direction is real, not its distance
  const sun = project([
    focus[0] + sunDirection[0],
    focus[1] + sunDirection[1],
    focus[2] + sunDirection[2],
  ]);
  const sunLabel = { text: "Sun", x: sun.x, y: sun.y + SUN_LABEL_OFFSET };
  const earth = project([0, 0, 0]);
  const enlarge = (radiusKm: number, minPixels: number) =>
    Math.max(
      minPixels,
      scale(radiusKm / KM_PER_LD) * radius * camera.zoom * MIN_ENLARGED
    );
  const earthRadius = mix(
    EARTH_RADIUS * radius * camera.zoom,
    enlarge(EARTH_KM, TRUE_SCALE_EARTH_PX),
    trueShare
  );
  const earthLabel =
    trueShare === 1
      ? {
          text: "Earth",
          x: earth.x,
          y: earth.y + earthRadius + LABEL_SIZE + 4,
        }
      : null;
  const isMoonRingLabelled =
    isCompressed || scale(1) * radius * camera.zoom >= LABELLED_RING_PX;
  const time = Date.parse(content.start) + minute * MINUTE_MS;

  const shown = asteroids.map((asteroid) => {
    const isSelected = asteroid.designation === selected;
    const isFarOut = asteroid.isFarOut && !isSelected;
    return { ...asteroid, isSelected, isFarOut };
  });
  const toLook = ({ designation, kind, isUncertain, isSelected }: AsteroidLook) => ({
    designation,
    kind,
    isUncertain,
    isSelected,
  });
  const markers = shown.map((asteroid) => {
    const { isSelected, isClosest, isFarOut } = asteroid;
    const position = toScenePosition(
      positionAt(asteroid.points, minute),
      scale
    );
    const body = project(position);
    const { x, y } = project([position[0], 0, position[2]]);
    return {
      ...toLook(asteroid),
      ...body,
      isClosest,
      isFarOut,
      // Its path has nothing to be read against at true scale
      foot: isFarOut || !isCompressed ? null : { x, y },
      // Earth is drawn larger than life, so it would hide very close passes
      order:
        isClosest || isSelected
          ? Math.max(earth.depth, body.depth)
          : body.depth,
    };
  });

  const marks = markers
    .filter(({ isClosest, isSelected }) => isClosest || isSelected)
    .map((marker) => squareAround(marker, BRACKET_REACH * marker.scale));
  const getRings = (avoid: Box[]) =>
    buildRings({
      rings: isCompressed ? RINGS : TRUE_SCALE_RINGS,
      isLabelled: isMoonRingLabelled,
      scale,
      camera,
      size,
      open,
      project,
      avoid: earthLabel ? [...avoid, boxOf(earthLabel)] : avoid,
    });
  const labels = labelMarkers(
    markers,
    new Map(
      shown.map(({ designation, label, name, isSelected }) => [
        designation,
        label ?? (isSelected ? name : null),
      ])
    ),
    [...marks, squareAround(earth, earthRadius)],
    [
      ...getRings(marks).flatMap(({ label }) => (label ? [boxOf(label)] : [])),
      boxOf(sunLabel),
      ...(earthLabel ? [boxOf(earthLabel)] : []),
    ],
    open
  );
  const labelBoxes = [...labels.values()].flatMap((label) =>
    label ? [boxOf(label)] : []
  );

  return {
    size,
    zoom: camera.zoom,
    // Again, as a ring's label makes room for an asteroid's
    rings: getRings([...marks, ...labelBoxes]),
    moonPath: projectAll(moonPath),
    paths: shown
      .filter(({ isFarOut }) => !isFarOut)
      .sort((a, b) => Number(a.isSelected) - Number(b.isSelected))
      .map((asteroid) => ({
        ...toLook(asteroid),
        points: projectAll(asteroid.path),
      })),
    earth: {
      x: earth.x,
      y: earth.y,
      depth: earth.depth,
      radius: earthRadius,
      label: earthLabel,
      dots: LAND.flatMap((place) => {
        const direction = toEarthDirection(place, time);
        const [x, y, depth] = rotate(direction);
        if (depth <= 0) return [];
        return [
          {
            x: earth.x + x * earthRadius,
            y: earth.y - y * earthRadius,
            depth,
            light: Math.max(0, dot(direction, sunDirection)),
          },
        ];
      }),
    },
    moon: {
      ...project(toScenePosition(positionAt(content.moon, minute), scale)),
      radius: mix(
        MOON_PX,
        enlarge(MOON_KM, TRUE_SCALE_MOON_PX),
        trueShare
      ),
    },
    sun: { ...sun, label: sunLabel },
    markers: markers.map((marker) => ({
      ...marker,
      label: labels.get(marker.designation) ?? null,
    })),
  };
};

/** The place of each asteroid's label, by designation */
const labelMarkers = (
  markers: Omit<Marker, "label">[],
  texts: Map<string, string | null>,
  important: Box[],
  obstacles: Box[],
  open: Box
) => {
  // The most important first, as they get the best places
  const sorted = [...markers].sort(
    (a, b) =>
      Number(b.isSelected) - Number(a.isSelected) ||
      Number(b.isClosest) - Number(a.isClosest)
  );
  const places = placeLabels(
    sorted.map((marker) => ({
      ...marker,
      text: texts.get(marker.designation) ?? null,
    })),
    important,
    obstacles,
    open
  );
  return new Map(sorted.map(({ designation }, i) => [designation, places[i]]));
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

interface RingOptions {
  rings: RingLook[];
  isLabelled: boolean;
  scale: Scale;
  camera: Camera;
  size: Size;
  open: Box;
  project: (position: ScenePosition) => Body;
  avoid: Box[];
}

const buildRings = ({
  rings,
  isLabelled,
  scale,
  camera,
  size,
  open,
  project,
  avoid,
}: RingOptions): Ring[] => {
  const isNarrow = size.width < LABELS_MIN_WIDTH;
  const placed = [...avoid];

  /** `angle` is from the point nearest to the viewer */
  const pointAt = (lunarDistances: number, angle: number): ScreenPoint => {
    const distance = scale(lunarDistances);
    const { x, y } = project([
      distance * Math.sin(angle - camera.yaw),
      0,
      distance * Math.cos(angle - camera.yaw),
    ]);
    return { x, y };
  };

  /**
   * Outside the ring, at the front on phones and at the front left elsewhere. When
   * there is no room, on the opposite side of Earth
   */
  const placeLabel = (lunarDistances: number, text: string) => {
    const front = isNarrow ? 0 : -Math.PI / 4;
    for (const angle of [front, front + Math.PI]) {
      const point = pointAt(lunarDistances, angle);
      // Seen from below, the front of the ring is above Earth
      const isAbove = camera.pitch < 0 === (angle === front);
      const y = isAbove ? point.y - 6 : point.y + LABEL_SIZE + 2;
      const label = { text, x: point.x, y };
      const box = boxOf(label);
      const isFree = !placed.some((other) => isOverlapping(box, other));
      if (isInside(box, open) && isFree) {
        placed.push(box);
        return label;
      }
    }
    return null;
  };

  return rings.map(({ lunarDistances, label, labelOnPhones }) => {
    const text = isNarrow ? labelOnPhones : label;
    return {
      lunarDistances,
      points: Array.from({ length: RING_POINTS + 1 }, (_, i) =>
        pointAt(lunarDistances, (i / RING_POINTS) * 2 * Math.PI)
      ),
      label: isLabelled && text ? placeLabel(lunarDistances, text) : null,
    };
  });
};
