import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { BESIDE_FOOTER } from "./beside-footer";

/** Matches the alert card's size, so the page doesn't shift when it loads. */
export function AlertCardPlaceholder() {
  return (
    <Card data-testid="alert-placeholder" className="@container p-6">
      <div className="flex items-center gap-5 @xl:gap-7">
        <Skeleton className="h-24 w-[58px] @xl:h-32 @xl:w-[77px]" />
        <div>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-1 h-8 w-32 @xl:h-9" />
          <Skeleton className="mt-3 h-1.5 w-34" />
          <Skeleton className="mt-3 h-5 w-40" />
        </div>
      </div>

      {/* Typical text, so it wraps at the same widths as the card's */}
      <Skeleton
        aria-hidden
        className="w-fit text-base leading-relaxed text-pretty text-transparent select-none @xl:text-lg"
      >
        Closest potentially hazardous pass this week: asteroid name, estimated
        size range, distance in lunar distances on the date.
      </Skeleton>

      <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 @xl:grid-cols-4">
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

/** Matches the alert bar's size */
export function AlertBarPlaceholder() {
  return (
    <div
      data-testid="alert-placeholder"
      className={cn(
        "flex h-12 w-full shrink-0 items-center border-t border-border bg-card px-4",
        BESIDE_FOOTER
      )}
    >
      <Skeleton className="h-5 w-64 max-w-full" />
    </div>
  );
}
