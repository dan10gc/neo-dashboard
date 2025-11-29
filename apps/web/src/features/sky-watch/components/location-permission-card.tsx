import { AlertCircle, CheckCircle, Lock, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { LocationState } from "../hooks/useObserverLocation";

export interface LocationPermissionCardProps {
  locationState: LocationState;
  onRequestPermission?: () => void;
  onClearLocation?: () => void;
  location?: {
    latitude: number;
    longitude: number;
  };
}

// Helper to format coordinates in military grid style
function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lon).toFixed(4)}°${lonDir}`;
}

export function LocationPermissionCard({
  locationState,
  onRequestPermission,
  onClearLocation,
  location,
}: LocationPermissionCardProps) {
  // Permission granted - show current location
  if (locationState === "granted" && location) {
    return (
      <div className="bg-zinc-950/50 border border-zinc-700 p-3 rounded-sm">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs text-zinc-500 uppercase tracking-wider">
            Observer Location
          </div>
          <div className="flex items-center gap-1 text-green-400 text-[10px] font-mono">
            <CheckCircle className="h-3 w-3" />
            <span>ENABLED</span>
          </div>
        </div>
        <div className="text-cyan-400 font-mono text-xs">
          GRID: {formatCoordinates(location.latitude, location.longitude)}
        </div>
        <div className="text-zinc-600 text-[10px] font-mono mt-1">
          ACCURACY: HIGH (GPS)
        </div>
        {onClearLocation && (
          <Button
            onClick={onClearLocation}
            variant="outline"
            className="w-full mt-3 border-zinc-600 hover:border-red-500/50 text-zinc-400 hover:text-red-400 font-mono text-[10px] py-1.5 rounded-sm transition-colors uppercase tracking-wider"
          >
            [CLEAR LOCATION]
          </Button>
        )}
      </div>
    );
  }

  // Permission denied
  if (locationState === "denied") {
    return (
      <div className="bg-red-950/20 border-2 border-red-500/30 rounded-sm p-4">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-sm bg-red-500/10 border border-red-500/30">
            <Lock className="h-5 w-5 text-red-400" />
          </div>
          <div className="flex-1">
            <h4 className="text-red-400 font-bold text-sm uppercase tracking-wider mb-1">
              Location Access Denied
            </h4>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Sky Watch needs your location to show which asteroids are visible from your area.
            </p>
          </div>
        </div>

        <div className="bg-zinc-900/50 rounded-sm p-3 mb-4 border border-zinc-700">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-2 font-mono">
            To Enable Location:
          </div>
          <ol className="text-xs text-zinc-400 space-y-1 list-decimal list-inside font-mono">
            <li>Click the lock icon in your browser's address bar</li>
            <li>Find "Location" permissions</li>
            <li>Select "Allow"</li>
            <li>Refresh this page</li>
          </ol>
        </div>

        <div className="text-center">
          <div className="text-xs text-zinc-500 mb-2 uppercase tracking-wider">
            Or enter your location manually:
          </div>
          <Button
            variant="outline"
            className="w-full border-zinc-600 hover:border-cyan-500/50 text-zinc-300 hover:text-cyan-400 font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors"
          >
            Enter Location Manually
          </Button>
        </div>
      </div>
    );
  }

  // Error state
  if (locationState === "error") {
    return (
      <div className="bg-red-950/20 border border-red-500/30 rounded-sm p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-sm bg-red-500/10 border border-red-500/30">
            <AlertCircle className="h-5 w-5 text-red-400" />
          </div>
          <div className="flex-1">
            <h4 className="text-red-400 font-bold text-sm uppercase tracking-wider mb-1">
              Location Error
            </h4>
            <p className="text-zinc-400 text-xs leading-relaxed mb-3">
              Unable to retrieve your location. Please try again or enter manually.
            </p>
            {onRequestPermission && (
              <Button
                onClick={onRequestPermission}
                variant="outline"
                className="w-full border-zinc-600 hover:border-cyan-500/50 text-zinc-300 hover:text-cyan-400 font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors"
              >
                Try Again
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (locationState === "loading") {
    return (
      <div className="bg-cyan-950/20 border-2 border-cyan-500/30 rounded-sm p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-sm bg-cyan-500/10 border border-cyan-500/30">
            <MapPin className="h-5 w-5 text-cyan-400 animate-pulse" />
          </div>
          <div className="flex-1">
            <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider mb-1">
              Requesting Location...
            </h4>
            <p className="text-zinc-400 text-xs font-mono">
              Please allow location access in your browser
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Not set - show call to action with educational content
  return (
    <div className="bg-zinc-900/50 border-2 border-zinc-700 rounded-sm p-4">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-sm bg-cyan-500/10 border border-cyan-500/30">
          <MapPin className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="flex-1">
          <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider mb-1">
            Enable Location for Sky Watch
          </h4>
          <p className="text-zinc-400 text-xs leading-relaxed">
            To see which asteroids are visible from your location, we need to know where you are.
          </p>
        </div>
      </div>

      {/* Why we need this */}
      <div className="bg-zinc-950/50 rounded-sm p-3 mb-4 border border-zinc-800">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-3.5 w-3.5 text-zinc-500" />
          <div className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
            Why We Need This
          </div>
        </div>
        <ul className="space-y-1.5 text-xs text-zinc-400">
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Calculate which asteroids are above your horizon</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Show exact viewing directions (compass bearings)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Determine best observation times for your timezone</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Generate accurate sky charts for your position</span>
          </li>
        </ul>
      </div>

      {/* Privacy note */}
      <div className="bg-zinc-950/50 rounded-sm p-3 mb-4 border border-zinc-800">
        <div className="flex items-center gap-2 mb-2">
          <Lock className="h-3.5 w-3.5 text-green-400" />
          <div className="text-xs text-green-400 uppercase tracking-wider font-bold">
            Privacy & Security
          </div>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Your location is only used locally in your browser. We don't store or send it to any
          server. You can revoke access at any time.
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-3">
        {onRequestPermission && (
          <Button
            onClick={onRequestPermission}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold uppercase tracking-wider text-xs py-2.5 rounded-sm transition-colors border border-cyan-500/50"
          >
            <MapPin className="h-4 w-4 inline mr-2" />
            Allow Location Access
          </Button>
        )}
        <Button
          variant="outline"
          className="w-full border-zinc-600 hover:border-cyan-500/50 text-zinc-300 hover:text-cyan-400 font-bold uppercase tracking-wider text-xs py-2.5 rounded-sm transition-colors"
        >
          Enter Manually
        </Button>
      </div>
    </div>
  );
}
