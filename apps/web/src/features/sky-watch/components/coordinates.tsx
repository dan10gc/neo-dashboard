import { cn } from "@/lib/utils";

import type { ObserverLocation } from "../hooks/useObserverLocation";
import { formatCoordinates } from "../lib/format-coordinates";

interface CoordinatesProps {
  location: ObserverLocation;
  className?: string;
}

/**
 * The user's coordinates. Always show them with this component: the class keeps
 * them out of PostHog's recordings, as the card promises.
 */
export function Coordinates({ location, className }: CoordinatesProps) {
  return (
    <p
      className={cn(
        "ph-no-capture font-mono text-sm text-muted-foreground",
        className
      )}
    >
      {formatCoordinates(location.latitude, location.longitude)}
    </p>
  );
}
