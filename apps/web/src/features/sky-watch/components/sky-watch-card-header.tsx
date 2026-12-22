import { Telescope } from "lucide-react";

import type { ObserverLocation } from "../hooks/useObserverLocation";
import { formatCoordinates } from "../lib/format-coordinates";

interface SkyWatchCardHeaderProps {
  /** Shown under the title once it is set */
  location: ObserverLocation | null;
}

export function SkyWatchCardHeader({ location }: SkyWatchCardHeaderProps) {
  return (
    <div className="mb-6 pb-4 border-b border-border">
      <div className="flex items-center gap-2">
        <Telescope className="h-4 w-4 text-bracket" />
        <h3 className="section-title">
          Observatory Visibility Scanner
        </h3>
      </div>

      {location && (
        <div className="mt-3 bg-background/50 border border-border rounded-sm p-2">
          <div className="flex items-center justify-between mb-1">
            <div className="eyebrow text-[10px]">
              Observer Location
            </div>
            <div className="flex items-center gap-1 text-foreground text-[10px] font-mono">
              <span className="h-1.5 w-1.5 bg-bracket rounded-full"></span>
              <span>ENABLED</span>
            </div>
          </div>
          <div className="text-foreground font-mono text-[10px]">
            GRID: {formatCoordinates(location.latitude, location.longitude)}
          </div>
        </div>
      )}
    </div>
  );
}
