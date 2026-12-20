import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ChartSkeletonProps {
  /** The chart this stands in for. Sizes match it so the page doesn't shift. */
  variant: "bar" | "scatter";
}

/** Invisible text that wraps at the same widths as the real label */
function TextSkeleton({
  className,
  children,
}: {
  className?: string;
  children: string;
}) {
  return (
    <Skeleton
      aria-hidden
      className={cn(
        "w-fit text-xs uppercase tracking-wider font-mono text-transparent select-none",
        className
      )}
    >
      {children}
    </Skeleton>
  );
}

// Fixed, so the bars don't jump when one skeleton replaces another
const BAR_HEIGHTS = [55, 80, 65, 95, 45, 70, 60];

export function ChartSkeleton({ variant }: ChartSkeletonProps) {
  return (
    <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
      <div>
        {/* Header */}
        <div className="flex items-center gap-2 mb-6 pb-4 border-b-2 border-zinc-700">
          <Skeleton className="h-5 w-5" />
          <TextSkeleton className="text-sm font-bold">
            {variant === "bar"
              ? "Close Approaches Over Time"
              : "Size vs Velocity Distribution"}
          </TextSkeleton>
        </div>

        {variant === "bar" ? <BarStats /> : <ScatterStats />}

        {/* Chart Area */}
        <div
          className={`bg-zinc-900/30 rounded-sm border border-zinc-700/50 ${
            variant === "bar" ? "p-4" : "p-2 sm:p-4"
          }`}
        >
          <div
            className={`flex items-end justify-around gap-2 px-4 ${
              variant === "bar" ? "h-[400px]" : "h-[480px]"
            }`}
          >
            {BAR_HEIGHTS.map((height, index) => (
              <Skeleton
                key={index}
                className="w-full"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-zinc-700/50">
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

function BarStats() {
  return (
    <>
      <div className="mb-6">
        <div className="bg-zinc-900/50 p-4 rounded-sm border border-zinc-700/50 inline-block align-top">
          <TextSkeleton className="mb-1">
            Average Approaches Per Day
          </TextSkeleton>
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-4 w-24 mt-1" />
        </div>
      </div>

      {/* Peak activity notice */}
      <TextSkeleton className="w-full p-3 border border-transparent mb-6 rounded-sm normal-case tracking-normal">
        PEAK ACTIVITY: Jan 10 with 10 approaches (1 potentially hazardous)
      </TextSkeleton>
    </>
  );
}

function ScatterStats() {
  return (
    <div className="grid grid-cols-2 gap-4 mb-6">
      {["Largest Object", "Fastest Object"].map((label) => (
        <div
          key={label}
          className="bg-zinc-900/50 p-3 sm:p-4 rounded-sm border border-zinc-700/50"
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
