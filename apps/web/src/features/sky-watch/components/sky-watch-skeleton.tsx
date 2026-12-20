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
    <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
      <div className="flex flex-col h-full">
        <SkyWatchCardHeader location={location ?? undefined} />
        {location ? <NoObjectsBody /> : <NoLocationBody />}
      </div>
    </Card>
  );
}

function NoObjectsBody() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-[69px] w-full rounded-sm" />
      <Skeleton className="h-9 w-full rounded-sm" />
      <Skeleton className="h-[15px] w-40 mx-auto" />
    </div>
  );
}

function NoLocationBody() {
  return (
    <div className="space-y-6 py-4">
      <Skeleton className="h-12 w-12 mx-auto rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-[34px] w-40 mx-auto rounded-sm" />
        {/* The card's text, so it wraps at the same widths */}
        <Skeleton
          aria-hidden
          className="text-center text-xs uppercase tracking-wider text-transparent select-none"
        >
          Enable positioning for visibility tracking
        </Skeleton>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-9 w-full rounded-sm" />
        <Skeleton className="h-9 w-full rounded-sm" />
      </div>
      <Skeleton className="h-[15px] w-48 mx-auto" />
    </div>
  );
}
