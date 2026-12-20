import { Telescope } from "lucide-react";

import type { ObserverLocation } from "../hooks/useObserverLocation";
import { formatCoordinates } from "../lib/format-coordinates";

interface SkyWatchCardHeaderProps {
  /** Shown under the title once it is set */
  location: ObserverLocation | null;
}

export function SkyWatchCardHeader({ location }: SkyWatchCardHeaderProps) {
  return (
    <div className="mb-6 pb-4 border-b-2 border-zinc-700">
      <div className="flex items-center gap-2">
        <Telescope className="h-4 w-4 text-cyan-400" />
        <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
          Observatory Visibility Scanner
        </h3>
      </div>

      {location && (
        <div className="mt-3 bg-zinc-900/50 border border-zinc-700 rounded-sm p-2">
          <div className="flex items-center justify-between mb-1">
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider">
              Observer Location
            </div>
            <div className="flex items-center gap-1 text-green-400 text-[10px] font-mono">
              <span className="h-1.5 w-1.5 bg-green-400 rounded-full"></span>
              <span>ENABLED</span>
            </div>
          </div>
          <div className="text-cyan-400 font-mono text-[10px]">
            GRID: {formatCoordinates(location.latitude, location.longitude)}
          </div>
        </div>
      )}
    </div>
  );
}
