import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  type Covered,
  type Frame,
  type Marker,
  NOT_COVERED,
  type ScreenPoint,
  type Size,
  type TracedScene,
  buildFrame,
} from "./build-frame";
import { type Camera, START_CAMERA, turn, zoom } from "./camera";
import { LABEL_FONT, drawFrame } from "./draw-frame";
import { faceAsteroid } from "./face-asteroid";
import { findMarkersNear } from "./find-markers-near";
import { type Glide, glideAt } from "./glide";

/** More is slower, and hard to see */
const MAX_PIXEL_RATIO = 2;
const ZOOM_PER_PIXEL = 0.0012;
/** Browsers send a trackpad pinch as a scroll with Ctrl, in smaller steps */
const PINCH_ZOOM_PER_PIXEL = 0.01;
const PIXELS_PER_LINE = 16;
/** A finger moves a little during a tap. Further than this is a drag */
const MAX_TAP_MOVE = 6;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const draw = (canvas: HTMLCanvasElement, size: Size, frame: Frame) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("The browser can't draw on a canvas");

  const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const width = Math.round(size.width * ratio);
  const height = Math.round(size.height * ratio);
  // Setting either one clears the canvas, even to the same number
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawFrame(ctx, frame);
};

/** From what a panel covers of the window to what it covers of the scene */
const toSceneEdges = (canvas: HTMLCanvasElement, inWindow: Covered): Covered => {
  const { right, bottom } = canvas.getBoundingClientRect();
  return {
    right: Math.max(0, inWindow.right - (window.innerWidth - right)),
    bottom: Math.max(0, inWindow.bottom - (window.innerHeight - bottom)),
  };
};

interface SceneCanvasOptions {
  minute: number;
  selected: string | null;
  /** From the window's edges, not the scene's */
  coveredRight: number;
  coveredBottom: number;
  /** With the asteroids that the tap could mean, the nearest first */
  onTap: (markers: Marker[], point: ScreenPoint) => void;
  /** Called when someone presses or scrolls the scene */
  onTouch: () => void;
}

/**
 * Draws the scene, and turns and zooms it by dragging, pinching and scrolling.
 * It also turns to an asteroid when it's selected, and moves out from under a
 * panel. The camera isn't React state, so moving it only draws and never renders.
 */
export const useSceneCanvas = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  scene: TracedScene,
  {
    minute,
    selected,
    coveredRight,
    coveredBottom,
    onTap,
    onTouch,
  }: SceneCanvasOptions
) => {
  const camera = useRef(START_CAMERA);
  const shown = useRef({ scene, minute, selected, covered: NOT_COVERED });
  const request = useRef<number | null>(null);
  const lastFrame = useRef<Frame | null>(null);

  /** The asteroid to turn to in the next frame */
  const toFace = useRef<string | null>(null);
  /** The yaw and pitch on the way to an asteroid */
  const turning = useRef<Glide | null>(null);
  /** The right and bottom that are covered, on the way to the real ones */
  const uncovering = useRef<Glide>({ from: [0, 0], to: [0, 0], start: -Infinity });

  // React's error boundaries don't see errors outside a render
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  if (failure) throw failure.error;

  const drawNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    if (size.width === 0 || size.height === 0) return false;

    const { scene, minute, selected } = shown.current;
    const covered = toSceneEdges(canvas, shown.current.covered);
    const now = performance.now();
    // The first frame has nothing to move from
    const isInstant =
      !lastFrame.current || window.matchMedia(REDUCED_MOTION_QUERY).matches;
    const start = isInstant ? -Infinity : now;
    try {
      const target = [covered.right, covered.bottom];
      if (uncovering.current.to.some((value, i) => value !== target[i])) {
        const from = glideAt(uncovering.current, now).values;
        uncovering.current = { from, to: target, start };
      }
      if (toFace.current) {
        const from = camera.current;
        const to = faceAsteroid(
          scene,
          toFace.current,
          minute,
          from,
          size,
          covered
        );
        toFace.current = null;
        turning.current = to && {
          from: [from.yaw, from.pitch],
          to: [to.yaw, to.pitch],
          start,
        };
      }

      const cover = glideAt(uncovering.current, now);
      const [right, bottom] = cover.values;
      const turned = turning.current && glideAt(turning.current, now);
      if (turned) {
        const [yaw, pitch] = turned.values;
        camera.current = { ...camera.current, yaw, pitch };
        if (turned.isDone) turning.current = null;
      }

      const frame = buildFrame(scene, minute, camera.current, size, {
        selected,
        covered: { right, bottom },
      });
      draw(canvas, size, frame);
      lastFrame.current = frame;
      return !cover.isDone || turning.current !== null;
    } catch (error) {
      setFailure({ error });
      return false;
    }
  }, [canvasRef]);

  /** Draws once before the next paint, however many changes there are */
  const requestDraw = useCallback(() => {
    const step = () => {
      request.current = null;
      const isMoving = drawNow();
      if (isMoving) request.current = requestAnimationFrame(step);
    };
    request.current ??= requestAnimationFrame(step);
  }, [drawNow]);

  useEffect(() => {
    const covered = { right: coveredRight, bottom: coveredBottom };
    shown.current = { scene, minute, selected, covered };
    requestDraw();
  }, [scene, minute, selected, coveredRight, coveredBottom, requestDraw]);

  // Only when it's selected: later the visitor may have turned away from it
  useEffect(() => {
    toFace.current = selected;
    if (!selected) turning.current = null;
  }, [selected]);

  // In a ref, so a render during a drag doesn't start the listeners again
  const handlers = useRef({ onTap, onTouch });
  useEffect(() => {
    handlers.current = { onTap, onTouch };
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    // At once, as changing the size clears the canvas
    const observer = new ResizeObserver(() => {
      if (drawNow()) requestDraw();
    });
    observer.observe(canvas);
    // The labels' font can arrive after the first draw
    void document.fonts.load(LABEL_FONT).then(requestDraw, () => {});

    return () => {
      observer.disconnect();
      if (request.current !== null) cancelAnimationFrame(request.current);
      request.current = null;
    };
  }, [canvasRef, drawNow, requestDraw]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const pointers = new Map<number, { x: number; y: number }>();
    const listeners = new AbortController();
    const { signal } = listeners;
    /** Where the first pointer went down, until it moves or a second one joins */
    let tapStart: ScreenPoint | null = null;

    const move = (next: Camera) => {
      camera.current = next;
      requestDraw();
    };
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    canvas.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0) return;
        handlers.current.onTouch();
        tapStart =
          pointers.size === 0 ? { x: event.clientX, y: event.clientY } : null;
        // So a drag goes on outside the scene
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      },
      { signal }
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        const last = pointers.get(event.pointerId);
        if (!last) return;
        const next = { x: event.clientX, y: event.clientY };
        const before = pointers.size === 2 ? spread() : 0;
        pointers.set(event.pointerId, next);
        if (
          tapStart &&
          Math.hypot(next.x - tapStart.x, next.y - tapStart.y) > MAX_TAP_MOVE
        ) {
          tapStart = null;
        }

        if (pointers.size === 1) {
          toFace.current = null;
          turning.current = null;
          move(turn(camera.current, next.x - last.x, next.y - last.y));
        } else if (before > 0) {
          move(zoom(camera.current, spread() / before));
        }
      },
      { signal }
    );
    for (const type of ["pointerup", "pointercancel"] as const) {
      canvas.addEventListener(
        type,
        (event) => pointers.delete(event.pointerId),
        { signal }
      );
    }
    // Not "pointerup": the browser's click comes after it, and would close
    // "Which one?" again
    canvas.addEventListener(
      "click",
      (event) => {
        if (!tapStart || !lastFrame.current) return;
        tapStart = null;
        const { left, top } = canvas.getBoundingClientRect();
        const point = { x: event.clientX - left, y: event.clientY - top };
        handlers.current.onTap(
          findMarkersNear(lastFrame.current, point),
          point
        );
      },
      { signal }
    );
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        handlers.current.onTouch();
        const pixels =
          event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
            ? event.deltaY
            : event.deltaY * PIXELS_PER_LINE;
        const speed = event.ctrlKey ? PINCH_ZOOM_PER_PIXEL : ZOOM_PER_PIXEL;
        move(zoom(camera.current, Math.exp(-pixels * speed)));
      },
      // React's own listener is passive, so it can't keep the page still
      { signal, passive: false }
    );

    return () => listeners.abort();
  }, [canvasRef, requestDraw]);
};
