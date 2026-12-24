import type { ObserverLocation } from "../hooks/useObserverLocation";

import { Coordinates } from "./coordinates";

interface SkyWatchCardHeaderProps {
  /** Shown under the title once it is set */
  location: ObserverLocation | null;
}

export function SkyWatchCardHeader({ location }: SkyWatchCardHeaderProps) {
  return (
    <div>
      <h3 className="section-title sm:text-lg">What can I see tonight?</h3>
      {location && <Coordinates location={location} className="mt-2" />}
    </div>
  );
}
