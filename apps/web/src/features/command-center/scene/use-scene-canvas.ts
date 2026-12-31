import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

import { type TracedScene, buildFrame } from "./build-frame";
import { type Camera, START_CAMERA, turn, zoom } from "./camera";
import { drawFrame } from "./draw-frame";

/** More is slower, and hard to see */
const MAX_PIXEL_RATIO = 2;
const ZOOM_PER_PIXEL = 0.0012;
/** Browsers send a trackpad pinch as a scroll with Ctrl, in smaller steps */
const PINCH_ZOOM_PER_PIXEL = 0.01;
const PIXELS_PER_LINE = 16;

const draw = (
  canvas: HTMLCanvasElement,
  scene: TracedScene,
  minute: number,
  camera: Camera
) => {
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  if (size.width === 0 || size.height === 0) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("The browser can't draw on a canvas");

  const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const width = Math.round(size.width * ratio);
  const height = Math.round(size.height * ratio);
  // Setting either one clears the canvas, even to the same number
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawFrame(ctx, buildFrame(scene, minute, camera, size));
};

/**
 * Draws the scene, and turns and zooms it by dragging, pinching and scrolling.
 * The camera isn't React state, so moving it only draws and never renders.
 */
export const useSceneCanvas = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  scene: TracedScene,
  minute: number
) => {
  const camera = useRef(START_CAMERA);
  const shown = useRef({ scene, minute });
  const request = useRef<number | null>(null);

  // React's error boundaries don't see errors outside a render
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  if (failure) throw failure.error;

  const drawNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      draw(canvas, shown.current.scene, shown.current.minute, camera.current);
    } catch (error) {
      setFailure({ error });
    }
  }, [canvasRef]);

  /** Draws once before the next paint, however many changes there are */
  const requestDraw = useCallback(() => {
    request.current ??= requestAnimationFrame(() => {
      request.current = null;
      drawNow();
    });
  }, [drawNow]);

  useEffect(() => {
    shown.current = { scene, minute };
    requestDraw();
  }, [scene, minute, requestDraw]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    // At once, as changing the size clears the canvas
    const observer = new ResizeObserver(drawNow);
    observer.observe(canvas);
    // The labels' font can arrive after the first draw
    void document.fonts.ready.then(requestDraw);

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

        if (pointers.size === 1) {
          move(turn(camera.current, next.x - last.x, next.y - last.y));
          pointers.set(event.pointerId, next);
        } else if (pointers.size === 2) {
          const before = spread();
          pointers.set(event.pointerId, next);
          if (before > 0) move(zoom(camera.current, spread() / before));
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
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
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
