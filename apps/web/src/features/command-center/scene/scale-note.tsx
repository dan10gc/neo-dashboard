import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/** Always says that the scene bends paths, and explains why on request */
export const ScaleNote = () => (
  <Popover>
    <PopoverTrigger asChild>
      <Button
        variant="ghost"
        className="h-auto min-h-11 shrink justify-start px-2 py-1 text-left text-xs font-normal whitespace-normal text-muted-foreground"
      >
        <Info aria-hidden />
        Distances compressed. Paths look more curved than they are.
      </Button>
    </PopoverTrigger>
    <PopoverContent
      aria-label="About the distances"
      side="top"
      align="start"
      collisionPadding={16}
      className="text-sm leading-relaxed text-muted-foreground"
    >
      Space near Earth is stretched so close passes are easier to see. Direction
      and distance from Earth are correct when read against the rings, but the
      shapes of paths are not.
    </PopoverContent>
  </Popover>
);
