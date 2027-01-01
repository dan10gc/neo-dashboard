import type { Ref } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { BESIDE_FOOTER } from "./beside-footer";

interface TrueScaleBarProps {
  /** Takes the focus when the sheet has shrunk to this */
  ref?: Ref<HTMLDivElement>;
  /** The asteroid's full name */
  name: string;
  onOpenDetails: () => void;
  /** Returns to the compressed view */
  onClose: () => void;
}

/**
 * What the details' sheet shrinks to on phones at true scale, so the path and the
 * timeline can both be used
 */
export const TrueScaleBar = ({
  ref,
  name,
  onOpenDetails,
  onClose,
}: TrueScaleBarProps) => (
  <div
    ref={ref}
    role="group"
    aria-label={`${name} at true scale`}
    tabIndex={-1}
    className={cn(
      "flex min-h-12 w-full shrink-0 items-center gap-2 border-t border-border bg-card px-4 outline-none",
      BESIDE_FOOTER
    )}
  >
    <span className="min-w-0 flex-1 truncate font-mono text-sm font-bold text-foreground">
      {name}
    </span>
    <Button variant="ghost" className="h-11 px-2 text-link" onClick={onOpenDetails}>
      Details
    </Button>
    <Button variant="ghost" className="h-11 px-2 text-link" onClick={onClose}>
      Compressed view
    </Button>
  </div>
);
