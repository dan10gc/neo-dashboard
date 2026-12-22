import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Matches the alert card's size, so the page doesn't shift when it loads. */
export function AlertCardSkeleton() {
  return (
    <Card data-testid="alert-card-skeleton" className="p-6">
      <div className="flex items-center gap-5 sm:gap-7">
        <Skeleton className="h-24 w-[58px] sm:h-32 sm:w-[77px]" />
        <div>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-1 h-8 w-32 sm:h-9" />
          <Skeleton className="mt-3 h-1.5 w-34" />
          <Skeleton className="mt-3 h-5 w-40" />
        </div>
      </div>

      {/* Typical text, so it wraps at the same widths as the card's */}
      <Skeleton
        aria-hidden
        className="w-fit text-base leading-relaxed text-pretty text-transparent select-none sm:text-lg"
      >
        Closest potentially hazardous pass this week: (2019 YZ3), 334 m, 22.8
        lunar distances on Fri, Dec 25.
      </Skeleton>

      <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
        {["w-16", "w-10", "w-28", "w-28"].map((width, index) => (
          <div key={index}>
            <Skeleton className={`h-4 max-w-full ${width}`} />
            <Skeleton className="mt-1 h-8 w-20" />
          </div>
        ))}
      </div>
    </Card>
  );
}
