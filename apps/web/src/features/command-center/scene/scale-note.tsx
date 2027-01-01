import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * Always says which scale the scene has. In the compressed view it explains on
 * request why paths bend.
 */
export const ScaleNote = ({ isTrueScale = false }: { isTrueScale?: boolean }) =>
  isTrueScale ? (
    <p className="flex min-h-11 items-center px-2 py-1 text-xs text-muted-foreground">
      True-scale distances. Earth, Moon and asteroid enlarged.
    </p>
  ) : (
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
        Space near Earth is stretched so close passes are easier to see.
        Direction and distance from Earth are correct when read against the
        rings, but the shapes of paths are not. Select an asteroid to see its
        path at true scale.
      </PopoverContent>
    </Popover>
  );
