import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const DESKTOP_ROWS = 10;
const MOBILE_ROWS = 3;

/** Matches the close approaches card's size, so the page doesn't shift. */
export function CloseApproachesSkeleton() {
  return (
    <Card data-testid="close-approaches-skeleton" className="gap-0 py-0">
      <div className="flex h-18 items-center justify-between border-b px-4 lg:px-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-8 w-20" />
      </div>

      {/* The table's header row */}
      <div className="hidden h-12 items-center border-b px-6 lg:flex">
        <Skeleton className="h-3 w-full" />
      </div>

      <div className="divide-y divide-border">
        {Array.from({ length: DESKTOP_ROWS }, (_, index) => (
          <div
            key={index}
            className={cn(
              "flex h-26 items-center justify-between gap-4 px-4 lg:h-16 lg:px-6",
              index >= MOBILE_ROWS && "max-lg:hidden"
            )}
          >
            <div className="max-lg:space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-44 lg:hidden" />
              <Skeleton className="h-4 w-32 lg:hidden" />
            </div>
            <Skeleton className="h-5 w-16" />
            {["w-20", "w-20", "w-16", "w-20"].map((width, cell) => (
              <Skeleton
                key={cell}
                className={cn("hidden h-4 lg:block", width)}
              />
            ))}
          </div>
        ))}
      </div>

      {/* The "Show all" button */}
      <div className="border-t p-2">
        <div className="flex h-9 items-center justify-center">
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    </Card>
  );
}
