import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import {
  REDUCED_MOTION_QUERY,
  SIDEWAYS_QUERY,
  WIDE_QUERY,
  useMediaQuery,
} from "@/hooks/useMediaQuery";
import type { SceneContent } from "@/lib/transformers";

import type { ShownTime } from "../timeline/create-timeline";

import {
  type Covered,
  NOT_COVERED,
  type ScreenPoint,
  traceScene,
} from "./build-frame";
import { createCameraMotion } from "./camera-motion";
import { findMarkersNear } from "./find-markers-near";
import { ScaleNote } from "./scale-note";
import { useSceneCanvas } from "./use-scene-canvas";
import { useSceneGestures } from "./use-scene-gestures";
import { ViewControls } from "./view-controls";
import { WhichOne } from "./which-one";

export interface SceneProps {
  /** Keep the same object until the week changes: a new one traces every path */
  content: SceneContent;
  /** Keep the same object. The scene reads the time from it on every frame */
  shownTime: ShownTime;
  /** The designation of the open asteroid. The scene turns to it */
  selected: string | null;
  /** A new number turns the scene to the open asteroid again */
  turnRequest?: number;
  /**
   * Shows only the open asteroid, with Earth and the Moon, at true scale. Only for
   * one that the scene has a path for
   */
  isTrueScale?: boolean;
  /** From the window's edges. Keep the same object until it changes */
  covered?: Covered;
  onSelect: (designation: string) => void;
}

interface Question {
  designations: string[];
  point: ScreenPoint;
}

/** Earth and the week's asteroids in 3D, on a canvas */
export function Scene({
  content,
  shownTime,
  selected,
  turnRequest = 0,
  isTrueScale = false,
  covered = NOT_COVERED,
  onSelect,
}: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const isWide = useMediaQuery(WIDE_QUERY);
  const isSideways = useMediaQuery(SIDEWAYS_QUERY);
  const traced = useMemo(() => traceScene(content), [content]);

  // Kept while it closes, so its content stays until it has gone
  const [question, setQuestion] = useState<Question | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const [motion] = useState(createCameraMotion);
  const isRotating = useSyncExternalStore(motion.subscribe, motion.isRotating);

  // Also when it's turned on later. The button can still start it
  const isMotionReduced = useMediaQuery(REDUCED_MOTION_QUERY);
  useEffect(() => {
    if (isMotionReduced) motion.setRotating(false);
  }, [motion, isMotionReduced]);

  const select = (designation: string) => {
    // Here too, as it may be the open one already
    motion.setRotating(false);
    onSelect(designation);
  };

  const lastFrame = useSceneCanvas(
    { canvasRef, sideRef, bottomRef, noteRef, buttonsRef },
    traced,
    motion,
    {
      shownTime,
      selected,
      turnRequest,
      isTrueScale,
      isSideways,
      coveredInWindow: covered,
    }
  );
  useSceneGestures(canvasRef, motion, {
    onTap: (point) => {
      if (!lastFrame.current) return;
      const markers = findMarkersNear(lastFrame.current, point);
      if (markers.length === 1) select(markers[0].designation);
      if (markers.length < 2) return;
      setQuestion({ designations: markers.map((m) => m.designation), point });
      setIsAsking(true);
    },
    onInteract: () => setIsAsking(false),
  });

  const atTrueScale = isTrueScale
    ? content.asteroids.find((a) => a.designation === selected)
    : undefined;
  const note = atTrueScale ? atTrueScale.uncertainty : content.notDrawn;

  const controls = (
    <ViewControls
      isWide={isWide}
      isRotating={isRotating}
      onRotatingChange={motion.setRotating}
      onMove={motion.press}
    />
  );

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={
          atTrueScale
            ? `The path of ${atTrueScale.name} at true scale, with Earth and the Moon's orbit.`
            : content.summary
        }
        className="absolute inset-0 size-full cursor-grab touch-none select-none active:cursor-grabbing"
      />
      {question && (
        <WhichOne
          // It only finds its place when it opens
          key={`${question.point.x},${question.point.y}`}
          isOpen={isAsking}
          point={question.point}
          // A refresh can take one away
          asteroids={question.designations.flatMap(
            (designation) =>
              content.asteroids.find((a) => a.designation === designation) ?? []
          )}
          onPick={(designation) => {
            setIsAsking(false);
            select(designation);
          }}
          onClose={() => setIsAsking(false)}
        />
      )}
      {isWide && (
        <div ref={sideRef} className="absolute top-6 left-0">
          {controls}
        </div>
      )}
      {/* Drags between the texts still turn the scene */}
      <div
        ref={bottomRef}
        // Beside a drawer, which would cover the end of the texts
        style={isWide ? { right: `calc(${covered.right}px + 0.5rem)` } : undefined}
        className="pointer-events-none absolute inset-x-2 bottom-1 flex items-end justify-between gap-2"
      >
        <div ref={noteRef} className="flex min-w-0 flex-col items-start">
          {note && <p className="px-2 text-xs text-foreground">{note}</p>}
          <div className="pointer-events-auto max-w-full">
            <ScaleNote isTrueScale={atTrueScale !== undefined} />
          </div>
        </div>
        {!isWide && (
          <div ref={buttonsRef} className="pointer-events-auto">
            {controls}
          </div>
        )}
      </div>
    </>
  );
}
