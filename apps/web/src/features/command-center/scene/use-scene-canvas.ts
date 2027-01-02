import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { ShownTime } from "../timeline/create-timeline";

import {
  type Covered,
  type Edges,
  type Frame,
  type Size,
  type TracedScene,
  buildFrame,
} from "./build-frame";
import type { CameraMotion } from "./camera-motion";
import { LABEL_FONT, drawFrame } from "./draw-frame";
import { fitBetween } from "./fit-between";
import { createScenePicker } from "./pick-scene";
import type { Box } from "./place-labels";

/** More is slower, and hard to see */
const MAX_PIXEL_RATIO = 2;
const MINUTE_MS = 60_000;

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

/** What the controls at the left and the bottom take of the scene */
const measureControls = (
  size: Size,
  side: HTMLElement | null,
  bottom: HTMLElement | null
): Edges => ({
  left: side ? side.offsetLeft + side.offsetWidth : 0,
  right: 0,
  bottom: bottom ? size.height - bottom.offsetTop : 0,
});

const boxIn = (canvas: HTMLElement, element: HTMLElement): Box => {
  const scene = canvas.getBoundingClientRect();
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return {
    left: left - scene.left,
    right: right - scene.left,
    top: top - scene.top,
    bottom: bottom - scene.top,
  };
};

/** On a phone held sideways the scene goes between the note and the buttons */
const measureBetween = (
  canvas: HTMLElement,
  size: Size,
  note: HTMLElement | null,
  buttons: HTMLElement | null
) => {
  if (!note || !buttons) return null;
  const corners = [boxIn(canvas, note), boxIn(canvas, buttons)];
  const controls = fitBetween(size, corners[0], corners[1]);
  return controls && { controls, corners };
};

/** What the controls and a panel take, from what the panel covers of the window */
const addPanel = (
  canvas: HTMLCanvasElement,
  controls: Edges,
  inWindow: Covered
): Edges => {
  const { right, bottom } = canvas.getBoundingClientRect();
  return {
    left: controls.left,
    right: Math.max(controls.right, inWindow.right - (window.innerWidth - right)),
    // A sheet covers the controls too
    bottom: Math.max(
      controls.bottom,
      inWindow.bottom - (window.innerHeight - bottom)
    ),
  };
};

interface SceneElements {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The controls that the scene stays clear of, with the canvas's own parent */
  sideRef: RefObject<HTMLElement | null>;
  bottomRef: RefObject<HTMLElement | null>;
  /** At the left and the right of the bottom */
  noteRef: RefObject<HTMLElement | null>;
  buttonsRef: RefObject<HTMLElement | null>;
}

interface SceneCanvasOptions {
  /** Keep the same object */
  shownTime: ShownTime;
  selected: string | null;
  turnRequest: number;
  /** Whether to show only the selected asteroid, at true scale */
  isTrueScale: boolean;
  /** On a phone held sideways, where the scene has little height */
  isSideways: boolean;
  /** What a panel covers, from the window's edges. Keep the same object */
  coveredInWindow: Covered;
}

/**
 * Draws the scene whenever something in it changes, and for as long as the
 * camera moves.
 *
 * @returns The frame on the screen
 */
export const useSceneCanvas = (
  { canvasRef, sideRef, bottomRef, noteRef, buttonsRef }: SceneElements,
  scene: TracedScene,
  motion: CameraMotion,
  {
    shownTime,
    selected,
    turnRequest,
    isTrueScale,
    isSideways,
    coveredInWindow,
  }: SceneCanvasOptions
) => {
  const shown = useRef({ scene, selected, isSideways, coveredInWindow });
  const request = useRef<number | null>(null);
  const lastFrame = useRef<Frame | null>(null);
  const [pickScene] = useState(createScenePicker);

  // React's error boundaries don't see errors outside a render
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  if (failure) throw failure.error;

  const drawNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    if (size.width === 0 || size.height === 0) return false;

    const { scene, selected } = shown.current;
    const minute =
      (shownTime.getTime() - Date.parse(scene.content.start)) / MINUTE_MS;
    try {
      const between = shown.current.isSideways
        ? measureBetween(canvas, size, noteRef.current, buttonsRef.current)
        : null;
      const controls =
        between?.controls ??
        measureControls(size, sideRef.current, bottomRef.current);
      const { camera, covered, trueScale, isMoving } = motion.advance({
        scene,
        minute,
        layout: {
          size,
          controls,
          covered: addPanel(canvas, controls, shown.current.coveredInWindow),
        },
      });
      const frame = buildFrame(pickScene(scene, trueScale), minute, camera, size, {
        // On the way back from true scale, the details can have closed already
        selected: trueScale?.designation ?? selected,
        controls,
        covered,
        corners: between?.corners,
      });
      draw(canvas, size, frame);
      lastFrame.current = frame;
      return isMoving;
    } catch (error) {
      setFailure({ error });
      return false;
    }
  }, [
    canvasRef,
    sideRef,
    bottomRef,
    noteRef,
    buttonsRef,
    motion,
    shownTime,
    pickScene,
  ]);

  /** Draws once before the next paint, however many changes there are */
  const requestDraw = useCallback(() => {
    const step = () => {
      request.current = null;
      const isMoving = drawNow();
      if (isMoving) request.current ??= requestAnimationFrame(step);
    };
    request.current ??= requestAnimationFrame(step);
  }, [drawNow]);

  useEffect(() => {
    shown.current = { scene, selected, isSideways, coveredInWindow };
    requestDraw();
  }, [scene, selected, isSideways, coveredInWindow, requestDraw]);

  useEffect(() => motion.subscribe(requestDraw), [motion, requestDraw]);
  useEffect(() => shownTime.subscribe(requestDraw), [shownTime, requestDraw]);

  // Only when it's selected or asked for: later the visitor may have turned away
  useEffect(() => motion.face(selected), [motion, selected, turnRequest]);

  useEffect(
    () => motion.setTrueScale(isTrueScale ? selected : null),
    [motion, isTrueScale, selected]
  );

  useEffect(() => {
    // At once, as changing the size clears the canvas
    const observer = new ResizeObserver(() => {
      if (drawNow()) requestDraw();
    });
    for (const ref of [canvasRef, sideRef, bottomRef, noteRef]) {
      if (ref.current) observer.observe(ref.current);
    }
    // The labels' font can arrive after the first draw
    void document.fonts.load(LABEL_FONT).then(requestDraw, () => {});

    return () => {
      observer.disconnect();
      if (request.current !== null) cancelAnimationFrame(request.current);
      request.current = null;
    };
  }, [canvasRef, sideRef, bottomRef, noteRef, drawNow, requestDraw]);

  return lastFrame;
};
