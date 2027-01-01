import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  type LucideIcon,
  Rotate3d,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import type { ViewMove } from "./camera";

const MOVES: { move: ViewMove; label: string; icon: LucideIcon }[] = [
  { move: "turn-left", label: "Turn left", icon: ArrowLeft },
  { move: "turn-right", label: "Turn right", icon: ArrowRight },
  { move: "tilt-up", label: "Tilt up", icon: ArrowUp },
  { move: "tilt-down", label: "Tilt down", icon: ArrowDown },
  { move: "zoom-in", label: "Zoom in", icon: ZoomIn },
  { move: "zoom-out", label: "Zoom out", icon: ZoomOut },
  { move: "reset", label: "Reset view", icon: RotateCcw },
];

interface ViewControlsProps {
  /** In a column on desktop. Otherwise in a row, with the view buttons behind "View" */
  isWide: boolean;
  isRotating: boolean;
  onRotatingChange: (isRotating: boolean) => void;
  onMove: (move: ViewMove) => void;
}

/** Turns, tilts, zooms and resets the scene without dragging it, and stops its rotation */
export const ViewControls = ({
  isWide,
  isRotating,
  onRotatingChange,
  onMove,
}: ViewControlsProps) => {
  const moves = MOVES.map(({ move, label, icon }) => (
    <IconButton
      key={move}
      label={label}
      icon={icon}
      onClick={() => onMove(move)}
    />
  ));
  const rotation = (
    <IconButton
      label={isRotating ? "Pause rotation" : "Start rotation"}
      // Not Play and Pause, which are the timeline's
      icon={Rotate3d}
      isOn={isRotating}
      onClick={() => onRotatingChange(!isRotating)}
    />
  );

  if (isWide) {
    return (
      // In two columns where the window is too short for one
      <div
        role="group"
        aria-label="View"
        className="grid w-fit gap-1 [@media(max-height:540px)]:grid-cols-2"
      >
        {rotation}
        {moves}
      </div>
    );
  }
  return (
    <div className="flex gap-1">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="h-11 px-3">
            View
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label="View"
          side="top"
          align="end"
          collisionPadding={8}
          className="grid w-fit grid-cols-4 gap-1 p-2"
        >
          {moves}
        </PopoverContent>
      </Popover>
      {rotation}
    </div>
  );
};

const IconButton = ({
  label,
  icon: Icon,
  isOn = false,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  /** Looks pressed. The label says so too */
  isOn?: boolean;
  onClick: () => void;
}) => (
  <Button
    variant="outline"
    size="icon"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={cn(
      "size-11 wide:size-9",
      isOn && "border-link text-link dark:border-link dark:bg-link/15"
    )}
  >
    <Icon aria-hidden />
  </Button>
);
