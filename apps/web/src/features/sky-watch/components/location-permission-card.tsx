import { AlertCircle, CheckCircle, Lock, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { LocationState } from "../hooks/useObserverLocation";
import { formatCoordinates } from "../lib/format-coordinates";

export interface LocationPermissionCardProps {
  locationState: LocationState;
  onRequestPermission?: () => void;
  onClearLocation?: () => void;
  location?: {
    latitude: number;
    longitude: number;
  };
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
      <div className="flex items-center gap-3 bg-background/50 p-4 rounded-md border border-border">
        <div className="p-2 rounded-lg bg-live/10 border border-live/30">
          <MapPin className="h-5 w-5 text-live" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="eyebrow">
              Your Location
            </div>
            <CheckCircle className="h-3 w-3 text-live" />
          </div>
          <div className="text-xs text-foreground font-mono">
            {formatCoordinates(location.latitude, location.longitude)}
          </div>
        </div>
        {onClearLocation && (
          <button
            type="button"
            onClick={onClearLocation}
            aria-label="Clear location"
            className="font-mono text-xs text-link hover:text-foreground uppercase tracking-wider font-bold px-3 py-1.5 rounded border border-input hover:border-link transition-colors"
          >
            Clear
          </button>
        )}
      </div>
    );
  }

  // Permission denied
  if (locationState === "denied") {
    return (
      <div className="bg-destructive/5 border border-destructive/30 rounded-lg p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-lg bg-destructive/10 border border-destructive/30">
            <Lock className="h-5 w-5 text-destructive" />
          </div>
          <div className="flex-1">
            <h4 className="font-mono text-destructive font-bold text-sm uppercase tracking-wider mb-1">
              Location Access Denied
            </h4>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Sky Watch needs your location to show which asteroids are visible from your area.
            </p>
          </div>
        </div>

        <div className="bg-background/50 rounded p-3 mb-4">
          <div className="eyebrow mb-2">
            To Enable Location:
          </div>
          <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Click the lock icon in your browser's address bar</li>
            <li>Find "Location" permissions</li>
            <li>Select "Allow"</li>
            <li>Refresh this page</li>
          </ol>
        </div>

        <div className="text-center">
        <div className="text-xs text-subtle mb-2">Or enter your location manually:</div>
          <Button
            variant="outline"
            className="font-mono text-xs font-semibold uppercase tracking-wider"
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
      <div className="bg-destructive/5 border border-destructive/30 rounded-sm p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-sm bg-destructive/10 border border-destructive/30">
            <AlertCircle className="h-5 w-5 text-destructive" />
          </div>
          <div className="flex-1">
            <h4 className="font-mono text-destructive font-bold text-sm uppercase tracking-wider mb-1">
              Location Error
            </h4>
            <p className="text-muted-foreground text-xs leading-relaxed mb-3">
              Unable to retrieve your location. Please try again or enter manually.
            </p>
            {onRequestPermission && (
              <Button
                onClick={onRequestPermission}
                variant="outline"
                className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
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
      <div className="bg-background/50 border border-bracket/50 rounded-sm p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-sm bg-bracket/10 border border-bracket/50">
            <MapPin className="h-5 w-5 text-bracket animate-pulse" />
          </div>
          <div className="flex-1">
            <h4 className="font-mono text-foreground font-bold text-sm uppercase tracking-wider mb-1">
              Requesting Location...
            </h4>
            <p className="text-muted-foreground text-xs font-mono">
              Please allow location access in your browser
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Not set - show call to action with educational content
  return (
    <div className="bg-background/50 border border-border rounded-sm p-4">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-sm bg-bracket/10 border border-bracket/50">
          <MapPin className="h-5 w-5 text-bracket" />
        </div>
        <div className="flex-1">
          <h4 className="font-mono text-foreground font-bold text-sm uppercase tracking-wider mb-1">
            Enable Location for Sky Watch
          </h4>
          <p className="text-muted-foreground text-xs leading-relaxed">
            To see which asteroids are visible from your location, we need to know where you are.
          </p>
        </div>
      </div>

      {/* Why we need this */}
      <div className="bg-background/50 rounded-sm p-3 mb-4 border border-border">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-3.5 w-3.5 text-subtle" />
          <div className="eyebrow font-bold">
            Why We Need This
          </div>
        </div>
        <ul className="space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-subtle mt-0.5">•</span>
            <span>Calculate which asteroids are above your horizon</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-subtle mt-0.5">•</span>
            <span>Show exact viewing directions (compass bearings)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-subtle mt-0.5">•</span>
            <span>Determine best observation times for your timezone</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-subtle mt-0.5">•</span>
            <span>Generate accurate sky charts for your position</span>
          </li>
        </ul>
      </div>

      {/* Privacy note */}
      <div className="bg-background/50 rounded-sm p-3 mb-4 border border-border">
        <div className="flex items-center gap-2 mb-2">
          <Lock className="h-3.5 w-3.5 text-subtle" />
          <div className="eyebrow font-bold">
            Privacy & Security
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Your location is only used locally in your browser. We don't store or send it to any
          server. You can revoke access at any time.
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-3">
        {onRequestPermission && (
          <Button
            onClick={onRequestPermission}
            className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
          >
            <MapPin className="h-4 w-4 inline mr-2" />
            Allow Location Access
          </Button>
        )}
        <Button
          variant="outline"
          className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
        >
          Enter Manually
        </Button>
      </div>
    </div>
  );
}
