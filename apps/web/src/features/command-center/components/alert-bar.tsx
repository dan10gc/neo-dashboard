import { ChevronUp } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { describePeriod } from "@/lib/dates";
import { levelStyle } from "@/lib/level-style";
import type { CloseApproachAssessment } from "@/lib/transformers";
import { cn } from "@/lib/utils";

import { AlertCard } from "./alert-card";
import { BESIDE_FOOTER } from "./beside-footer";

/** The alert on one line, for phones and small windows. It opens the full card. */
export function AlertBar({
  assessment,
  earlierDates,
  onOpen,
}: {
  assessment: CloseApproachAssessment;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  /** When the sheet with the full card opens */
  onOpen?: () => void;
}) {
  const { level, closestPha } = assessment;

  return (
    <Sheet onOpenChange={(isOpen) => isOpen && onOpen?.()}>
      <SheetTrigger
        style={levelStyle(level.score)}
        className={cn(
          "flex min-h-12 w-full shrink-0 items-center gap-3 border-t border-(--level)/35 bg-[color-mix(in_srgb,var(--level)_9%,var(--card))] px-4 py-2 text-left text-sm text-muted-foreground sideways:py-0 sideways:leading-tight",
          BESIDE_FOOTER
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="sr-only">Alert level </span>
          <span className="font-mono text-xl leading-none font-bold text-(--level)">
            {level.score}
          </span>{" "}
          <span className="font-semibold text-foreground">{level.name}</span> ·{" "}
          {closestPha ? (
            <>
              closest PHA{" "}
              <span className="whitespace-nowrap">
                {closestPha.lunarDistances.toFixed(1)} LD
              </span>
            </>
          ) : (
            `no PHAs ${describePeriod(earlierDates)}`
          )}
        </span>
        <ChevronUp aria-hidden className="size-4 shrink-0 text-link" />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="mx-auto flex max-h-[calc(100dvh-1.5rem)] sideways:h-full max-w-[640px] flex-col overflow-y-auto"
      >
        <SheetTitle className="section-title pr-8">
          {earlierDates
            ? `Alert level for ${earlierDates}`
            : "This week's alert level"}
        </SheetTitle>
        <AlertCard assessment={assessment} earlierDates={earlierDates} />
      </SheetContent>
    </Sheet>
  );
}
