import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const CHIP = "rounded-[3px] font-mono font-semibold tracking-wider uppercase";

export const ObjectChip = ({ isPha }: { isPha: boolean }) =>
  isPha ? (
    <PhaChip />
  ) : (
    <Badge
      variant="outline"
      className={`${CHIP} border-other/50 bg-other/10 text-other-foreground`}
    >
      <span aria-hidden>●</span> Other
    </Badge>
  );

/** Explains the term on hover, keyboard focus or tap */
const PhaChip = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Tooltip open={isOpen} onOpenChange={setIsOpen}>
      <Badge
        asChild
        variant="outline"
        className={`${CHIP} border-pha/50 bg-pha/10 text-pha`}
      >
        <TooltipTrigger
          type="button"
          onClick={(event) => {
            // Radix closes tooltips on click, so a tap would never open one
            event.preventDefault();
            setIsOpen(true);
          }}
        >
          <span aria-hidden>◆</span> PHA
        </TooltipTrigger>
      </Badge>
      <TooltipContent
        collisionPadding={16}
        className="max-w-72 border bg-popover text-popover-foreground"
      >
        <p className="mb-1 font-semibold text-pha">
          Potentially hazardous asteroid
        </p>
        <p>
          NASA&apos;s label for objects about 140 m or larger whose orbit comes
          within 0.05 AU of Earth&apos;s. It doesn&apos;t mean an impact is
          expected.
        </p>
      </TooltipContent>
    </Tooltip>
  );
};
