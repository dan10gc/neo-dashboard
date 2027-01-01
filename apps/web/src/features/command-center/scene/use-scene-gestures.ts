import { type RefObject, useEffect, useRef } from "react";

import type { ScreenPoint } from "./build-frame";
import type { CameraMotion } from "./camera-motion";

const ZOOM_PER_PIXEL = 0.0012;
/** Browsers send a trackpad pinch as a scroll with Ctrl, in smaller steps */
const PINCH_ZOOM_PER_PIXEL = 0.01;
const PIXELS_PER_LINE = 16;
/** A finger moves a little during a tap. Further than this is a drag */
const MAX_TAP_MOVE = 6;

interface SceneGestures {
  /** At a place in the scene */
  onTap: (point: ScreenPoint) => void;
  /** Called when someone presses or zooms the scene */
  onInteract: () => void;
}

/**
 * Turns the scene by dragging, zooms it by pinching and scrolling, and finds taps.
 * Where the page itself scrolls, scrolling does that instead of zooming.
 */
export const useSceneGestures = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  motion: CameraMotion,
  { onTap, onInteract }: SceneGestures
) => {
  // In a ref, so a render during a drag doesn't start the listeners again
  const handlers = useRef({ onTap, onInteract });
  useEffect(() => {
    handlers.current = { onTap, onInteract };
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const pointers = new Map<number, ScreenPoint>();
    const listeners = new AbortController();
    const { signal } = listeners;
    /** Where the first pointer went down, until it moves or a second one joins */
    let tapStart: ScreenPoint | null = null;
    /** Until every finger is up, so the last one doesn't turn the scene */
    let isPinch = false;

    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    canvas.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0) return;
        handlers.current.onInteract();
        const point = { x: event.clientX, y: event.clientY };
        isPinch = pointers.size > 0;
        tapStart = isPinch ? null : point;
        // So a drag goes on outside the scene
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, point);
      },
      { signal }
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        const last = pointers.get(event.pointerId);
        if (!last) return;
        const next = { x: event.clientX, y: event.clientY };
        if (tapStart) {
          const moved = Math.hypot(next.x - tapStart.x, next.y - tapStart.y);
          // Still a tap. A drag then starts from where the pointer went down
          if (moved <= MAX_TAP_MOVE) return;
          tapStart = null;
        }
        const before = pointers.size === 2 ? spread() : 0;
        pointers.set(event.pointerId, next);

        if (!isPinch) {
          motion.drag(next.x - last.x, next.y - last.y);
        } else if (before > 0) {
          motion.zoomBy(spread() / before);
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
        if (!tapStart) return;
        tapStart = null;
        const { left, top } = canvas.getBoundingClientRect();
        handlers.current.onTap({
          x: event.clientX - left,
          y: event.clientY - top,
        });
      },
      { signal }
    );
    canvas.addEventListener(
      "wheel",
      (event) => {
        // In very short windows the page scrolls, and the scene can cover the window
        const { scrollHeight, clientHeight } = document.documentElement;
        if (!event.ctrlKey && scrollHeight > clientHeight) return;
        event.preventDefault();
        handlers.current.onInteract();
        const pixels =
          event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
            ? event.deltaY
            : event.deltaY * PIXELS_PER_LINE;
        const speed = event.ctrlKey ? PINCH_ZOOM_PER_PIXEL : ZOOM_PER_PIXEL;
        motion.zoomBy(Math.exp(-pixels * speed));
      },
      // React's own listener is passive, so it can't keep the page still
      { signal, passive: false }
    );

    return () => listeners.abort();
  }, [canvasRef, motion]);
};
