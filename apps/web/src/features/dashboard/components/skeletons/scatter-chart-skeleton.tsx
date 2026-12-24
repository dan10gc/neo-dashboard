import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { TextSkeleton } from "./text-skeleton";

const BODY_TEXT = "font-sans normal-case tracking-normal lg:text-sm";

/** In percent. Fixed, so they don't jump when one skeleton replaces another */
const POINTS = [
  { left: 12, top: 72 },
  { left: 20, top: 48 },
  { left: 27, top: 66 },
  { left: 33, top: 28 },
  { left: 38, top: 58 },
  { left: 44, top: 40 },
  { left: 52, top: 70 },
  { left: 63, top: 52 },
];

/** Matches the size vs. speed card's size, so the page doesn't shift. */
export function ScatterChartSkeleton() {
  return (
    <Card data-testid="size-vs-speed-skeleton" className="gap-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <TextSkeleton className="text-base font-bold tracking-[0.12em]">
          Size vs. speed
        </TextSkeleton>
        <TextSkeleton className={BODY_TEXT}>
          diameter on a log scale
        </TextSkeleton>
      </div>

      <div className="relative h-[280px]">
        {POINTS.map(({ left, top }) => (
          <Skeleton
            key={left}
            className="absolute size-3 rounded-full"
            style={{ left: `${left}%`, top: `${top}%` }}
          />
        ))}
      </div>

      <div className="flex flex-wrap justify-between gap-x-6 gap-y-2">
        <TextSkeleton className={BODY_TEXT}>
          Speed, km/s ↑ · Diameter →
        </TextSkeleton>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {["Potentially hazardous", "Other"].map((label) => (
            <div key={label} className="flex items-center gap-2">
              <Skeleton className="size-2.5" />
              <TextSkeleton className={BODY_TEXT}>{label}</TextSkeleton>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
