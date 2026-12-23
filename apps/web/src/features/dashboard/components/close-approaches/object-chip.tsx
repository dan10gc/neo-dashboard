import { useRef, useState } from "react";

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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = (open: boolean) => {
    // Radix closes tooltips on scroll, but focusing a chip that is off screen
    // scrolls the page, which would hide the explanation straight away
    const isScroll = window.event?.type === "scroll";
    if (!open && isScroll && document.activeElement === triggerRef.current) {
      return;
    }
    setIsOpen(open);
  };

  return (
    <Tooltip open={isOpen} onOpenChange={handleOpenChange}>
      <Badge
        asChild
        variant="outline"
        // The pseudo-element makes it easier to tap
        className={`${CHIP} relative overflow-visible border-pha/50 bg-pha/10 text-pha before:absolute before:-inset-2`}
      >
        <TooltipTrigger
          ref={triggerRef}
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
        className="max-w-72 border bg-popover text-popover-foreground [&_svg]:bg-popover [&_svg]:fill-popover"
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
