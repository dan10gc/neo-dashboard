import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import type { SceneAsteroid } from "@/lib/transformers";

import type { ScreenPoint } from "./build-frame";

interface WhichOneProps {
  isOpen: boolean;
  asteroids: Pick<SceneAsteroid, "designation" | "name" | "missDistance">[];
  /** Where the tap was, in the nearest positioned parent */
  point: ScreenPoint;
  onPick: (designation: string) => void;
  onClose: () => void;
}

/** Asks which asteroid to open, after a tap that could mean several */
export const WhichOne = ({
  isOpen,
  asteroids,
  point,
  onPick,
  onClose,
}: WhichOneProps) => (
  <Popover open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <PopoverAnchor
      className="pointer-events-none absolute size-0"
      style={{ left: point.x, top: point.y }}
    />
    <PopoverContent
      aria-label="Which one?"
      sideOffset={12}
      collisionPadding={8}
      className="flex max-h-(--radix-popover-content-available-height) w-64 flex-col p-0"
      // The scene closes it by itself. For a touch this comes after the tap, so
      // it would close the question that the tap has just opened
      onInteractOutside={(event) => {
        if (event.target instanceof HTMLCanvasElement) event.preventDefault();
      }}
    >
      <h3 className="shrink-0 px-4 pt-3 pb-1 text-sm font-semibold">
        Which one?
      </h3>
      <ul className="min-h-0 overflow-y-auto p-1">
        {asteroids.map(({ designation, name, missDistance }) => (
          <li key={designation}>
            <button
              type="button"
              onClick={() => onPick(designation)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-sm px-3 py-2 font-mono text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              <span className="text-left font-semibold">{name}</span>{" "}
              <span className="shrink-0 text-right">
                {missDistance.ld}{" "}
                <span className="block text-xs text-subtle">
                  {missDistance.au}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </PopoverContent>
  </Popover>
);
