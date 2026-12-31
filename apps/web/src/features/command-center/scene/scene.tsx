import { useMemo, useRef, useState } from "react";

import type { SceneContent } from "@/lib/transformers";

import {
  type Covered,
  NOT_COVERED,
  type ScreenPoint,
  traceScene,
} from "./build-frame";
import { ScaleNote } from "./scale-note";
import { useSceneCanvas } from "./use-scene-canvas";
import { WhichOne } from "./which-one";

export interface SceneProps {
  /** Keep the same object until the week changes: a new one traces every path */
  content: SceneContent;
  /** The time to show, since the start of the tracking window */
  minute: number;
  /** The designation of the open asteroid. The scene turns to it */
  selected: string | null;
  /** How far a panel reaches over the window's right and bottom edges */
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
  minute,
  selected,
  covered = NOT_COVERED,
  onSelect,
}: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const traced = useMemo(() => traceScene(content), [content]);

  // Kept while it closes, so its content stays until it has gone
  const [question, setQuestion] = useState<Question | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  useSceneCanvas(canvasRef, traced, {
    minute,
    selected,
    coveredRight: covered.right,
    coveredBottom: covered.bottom,
    onTap: (markers, point) => {
      if (markers.length === 1) onSelect(markers[0].designation);
      if (markers.length < 2) return;
      setQuestion({ designations: markers.map((m) => m.designation), point });
      setIsAsking(true);
    },
    onTouch: () => setIsAsking(false),
  });

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={content.summary}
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
            onSelect(designation);
          }}
          onClose={() => setIsAsking(false)}
        />
      )}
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
