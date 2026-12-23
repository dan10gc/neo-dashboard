import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { TextSkeleton } from "./text-skeleton";

// Fixed, so the bars don't jump when one skeleton replaces another
const BAR_HEIGHTS = [55, 80, 65, 95, 45, 70, 60];

/** Matches the approaches per day card's size, so the page doesn't shift. */
export function ApproachBarChartSkeleton() {
  return (
    <Card
      data-testid="approaches-per-day-skeleton"
      className="gap-5 p-4 lg:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <TextSkeleton className="text-base font-bold tracking-[0.12em]">
          Approaches per day
        </TextSkeleton>
        <TextSkeleton className="font-sans normal-case tracking-normal lg:text-sm">
          avg 5.7 / day · peak Dec 23 (8)
        </TextSkeleton>
      </div>

      <div className="flex h-[280px] items-end justify-around gap-2 pb-8 pl-7">
        {BAR_HEIGHTS.map((height, index) => (
          <Skeleton
            key={index}
            className="w-9 min-w-0"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {["Potentially hazardous", "Other", "Daily average"].map((label) => (
          <div key={label} className="flex items-center gap-2">
            <Skeleton className="size-3" />
            <TextSkeleton className="font-sans normal-case tracking-normal lg:text-sm">
              {label}
            </TextSkeleton>
          </div>
        ))}
      </div>
    </Card>
  );
}
