import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { TextSkeleton } from "./text-skeleton";

// Fixed, so the bars don't jump when one skeleton replaces another
const BAR_HEIGHTS = [55, 80, 65, 95, 45, 70, 60];

/** Matches the size vs. speed card's size, so the page doesn't shift. */
export function ScatterChartSkeleton() {
  return (
    <Card className="p-6">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
          <Skeleton className="h-5 w-5" />
          <TextSkeleton className="text-base font-bold tracking-[0.12em]">
            Size vs Velocity Distribution
          </TextSkeleton>
        </div>

        <ScatterStats />

        {/* Chart Area */}
        <div className="bg-background/50 rounded-sm border border-border p-2 sm:p-4">
          <div className="flex h-[480px] items-end justify-around gap-2 px-4">
            {BAR_HEIGHTS.map((height, index) => (
              <Skeleton
                key={index}
                className="w-full"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
            {["Non-Hazardous", "Potentially Hazardous"].map((label) => (
              <div key={label} className="flex items-center gap-2">
                <Skeleton className="w-3 h-3" />
                <TextSkeleton>{label}</TextSkeleton>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function ScatterStats() {
  return (
    <div className="grid grid-cols-2 gap-4 mb-6">
      {["Largest Object", "Fastest Object"].map((label) => (
        <div
          key={label}
          className="bg-background/50 p-3 sm:p-4 rounded-sm border border-border"
        >
          <div className="flex items-center gap-1 mb-1">
            <Skeleton className="h-3 w-3" />
            <TextSkeleton>{label}</TextSkeleton>
          </div>
          <Skeleton className="h-7 sm:h-8 md:h-9 w-20" />
          <Skeleton className="h-4 w-24 mt-1" />
          <Skeleton className="h-4 w-32 max-w-full mt-2" />
        </div>
      ))}
    </div>
  );
}
