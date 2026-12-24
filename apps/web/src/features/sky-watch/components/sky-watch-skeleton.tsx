import { useState } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { loadLocationFromStorage } from "../hooks/useObserverLocation";

import { SkyWatchCardHeader } from "./sky-watch-card-header";

/**
 * Matches the height of the card, which depends on whether a location is saved.
 * With a location it assumes nothing is visible, as that isn't known yet.
 */
export function SkyWatchSkeleton() {
  const [location] = useState(loadLocationFromStorage);

  return (
    <Card data-testid="sky-watch-skeleton" className="p-6">
      <SkyWatchCardHeader location={location} />
      {/* The card's text, so it wraps at the same widths */}
      <Skeleton
        aria-hidden
        className="w-fit text-base leading-relaxed text-pretty text-transparent select-none"
      >
        {location
          ? "No observable objects in the current viewing window."
          : "See which of this week's asteroids are above your horizon after dark. Your location stays in this browser."}
      </Skeleton>
      {location && (
        <div className="space-y-2">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
      )}
      <Skeleton className="mt-auto h-10 w-full" />
    </Card>
  );
}
