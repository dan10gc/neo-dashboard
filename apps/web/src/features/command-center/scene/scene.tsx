import { useMemo, useRef } from "react";

import type { SceneContent } from "@/lib/transformers";

import { traceScene } from "./build-frame";
import { ScaleNote } from "./scale-note";
import { useSceneCanvas } from "./use-scene-canvas";

export interface SceneProps {
  /** Keep the same object until the week changes: a new one traces every path */
  content: SceneContent;
  /** The time to show, since the start of the tracking window */
  minute: number;
}

/** Earth and the week's asteroids in 3D, on a canvas */
export function Scene({ content, minute }: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const traced = useMemo(() => traceScene(content), [content]);
  useSceneCanvas(canvasRef, traced, minute);

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={content.summary}
        className="absolute inset-0 size-full cursor-grab touch-none select-none active:cursor-grabbing"
      />
      {/* Drags between the texts still turn the scene */}
      <div className="pointer-events-none absolute inset-x-2 bottom-1 flex flex-col items-start">
        {content.notDrawn && (
          <p className="px-2 text-xs text-foreground">{content.notDrawn}</p>
        )}
        <div className="pointer-events-auto max-w-full">
          <ScaleNote />
        </div>
      </div>
    </>
  );
}
