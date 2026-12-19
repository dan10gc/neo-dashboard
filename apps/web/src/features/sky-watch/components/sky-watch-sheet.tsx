import { AlertCircle, Clock, Telescope } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import type { VisibleAsteroid } from "../hooks/useAsteroidVisibility";
import type { LocationState } from "../hooks/useObserverLocation";

import { LocationPermissionCard } from "./location-permission-card";

interface SkyWatchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: { latitude: number; longitude: number } | null;
  locationState: LocationState;
  visibleAsteroids: VisibleAsteroid[];
  moonPhase: string;
  moonCondition: string;
  onRequestLocation: () => void;
  onClearLocation?: () => void;
}

/**
 * Format date for display
 */
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Observation Tips Section
 */
function ObservationTips() {
  return (
    <details className="group mt-6 border-t border-zinc-700 pt-4">
      <summary className="text-xs text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-zinc-300 font-bold">
        Observation Tips ▼
      </summary>

      <div className="mt-3 space-y-3">
        {/* Best Conditions */}
        <div>
          <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider mb-2">
            Best Conditions
          </div>
          <ul className="space-y-1 text-[10px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>New moon phase (0-25% illumination)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Clear, dark skies away from city lights</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>After midnight for darkest skies</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Allow 20-30 minutes for eyes to adjust</span>
            </li>
          </ul>
        </div>

        {/* Equipment Guide */}
        <div>
          <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider mb-2">
            Equipment Guide
          </div>
          <ul className="space-y-1 text-[10px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Mag &lt;6: Naked eye (exceptional)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Mag 6-10: Binoculars sufficient</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Mag 10-14: 8" telescope recommended</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Mag &gt;14: 12"+ telescope required</span>
            </li>
          </ul>
        </div>

        {/* Tracking Tips */}
        <div>
          <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider mb-2">
            Tracking Tips
          </div>
          <ul className="space-y-1 text-[10px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Asteroids move slowly against star background</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>Use red flashlight to preserve night vision</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400">•</span>
              <span>PHAs are typically brighter than average</span>
            </li>
          </ul>
        </div>
      </div>
    </details>
  );
}

/**
 * Sky Watch Sheet - Detailed asteroid visibility list
 */
export function SkyWatchSheet({
  open,
  onOpenChange,
  location,
  locationState,
  visibleAsteroids,
  moonPhase,
  moonCondition,
  onRequestLocation,
  onClearLocation,
}: SkyWatchSheetProps) {
  const today = new Date();
  const hasLocation = locationState === "granted" && location;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl bg-zinc-900 border-l-2 border-zinc-700 overflow-y-auto"
      >
        {/* Header */}
        <SheetHeader className="border-b-2 border-zinc-700 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 border-2 border-cyan-500/30">
              <Telescope className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                Sky Watch
              </SheetTitle>
              <SheetDescription className="text-zinc-500 text-xs uppercase tracking-wider mt-1">
                Observable Asteroids Tonight
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Location Permission Card */}
        <div className="mb-6">
          <LocationPermissionCard
            locationState={locationState}
            location={location || undefined}
            onRequestPermission={onRequestLocation}
            onClearLocation={onClearLocation}
          />
        </div>

        {/* Content when NO location permission */}
        {!hasLocation && (
          <div className="bg-zinc-900/50 border-2 border-zinc-800 rounded-lg p-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-zinc-600" />
            <h3 className="text-zinc-400 font-bold text-sm uppercase tracking-wider mb-2">
              Location Required
            </h3>
            <p className="text-zinc-500 text-xs max-w-xs mx-auto leading-relaxed">
              Enable location access above to see which asteroids are visible from your area tonight.
            </p>
          </div>
        )}
        

        {/* Content when location IS granted */}
        {hasLocation && (
          <>
            {/* Observing Conditions */}
            <div className="bg-zinc-950/50 border border-zinc-700 p-4 rounded-sm">
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-3">
                Observing Conditions
              </div>
              <div className="grid grid-cols-2 gap-4 text-[10px] font-mono">
                <div>
                  <div className="text-zinc-600">DATE</div>
                  <div className="text-zinc-400">{formatDate(today)}</div>
                </div>
                <div>
                  <div className="text-zinc-600">MOON PHASE</div>
                  <div className="text-zinc-400">{moonPhase}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-zinc-600">CONDITIONS</div>
                  <div
                    className={`font-bold ${
                      moonCondition === "EXCELLENT"
                        ? "text-green-400"
                        : moonCondition === "GOOD"
                        ? "text-cyan-400"
                        : moonCondition === "MODERATE"
                        ? "text-yellow-400"
                        : "text-orange-400"
                    }`}
                  >
                    {moonCondition}
                  </div>
                </div>
              </div>
            </div>

            {/* Asteroid List */}
            <div className="space-y-4 mt-6">
              <div className="flex items-center gap-2 pb-2 border-b-2 border-zinc-800">
                <Clock className="h-4 w-4 text-cyan-400" />
                <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
                  Observable Tonight
                </h3>
                <span className="ml-auto text-xs text-zinc-500 font-mono">
                  {visibleAsteroids.length} OBJECTS
                </span>
              </div>

              {visibleAsteroids.length === 0 ? (
                // Enhanced Empty State
                <div className="bg-zinc-950/50 border border-zinc-700 p-6 rounded-sm">
                  <div className="text-orange-400 font-bold text-sm uppercase mb-4 text-center">
                    No Observable Objects Tonight
                  </div>

                  {/* Why nothing visible */}
                  <div className="mb-4">
                    <div className="text-zinc-600 text-xs mb-2 uppercase tracking-wider">
                      Analysis
                    </div>
                    <ul className="text-zinc-500 text-[10px] space-y-1 font-mono">
                      <li>• Moon: {moonPhase} (glare interference)</li>
                      <li>• All asteroids below magnitude threshold (&lt;15 mag)</li>
                      <li>• Optimal viewing requires darker conditions</li>
                    </ul>
                  </div>

                  {/* Next opportunity placeholder */}
                  <div className="mb-4">
                    <div className="text-zinc-600 text-xs mb-2 uppercase tracking-wider">
                      Next Opportunity
                    </div>
                    <div className="text-zinc-500 text-[10px] font-mono">
                      Check back during new moon phase for best visibility
                    </div>
                  </div>

                  {/* Inline tips for empty state */}
                  <div className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-sm">
                    <div className="text-cyan-400 text-[10px] font-bold uppercase tracking-wider mb-2">
                      Best Viewing Conditions
                    </div>
                    <ul className="space-y-1 text-[10px] text-zinc-400">
                      <li className="flex items-start gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>New moon phase (0-25% illumination)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>PHAs are typically brighter targets</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-cyan-400">•</span>
                        <span>Close approaches (&lt;0.1 AU) increase brightness</span>
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                // List of visible asteroids
                <div className="space-y-4">
                  {visibleAsteroids.map((asteroid, index) => (
                    <div
                      key={asteroid.id}
                      className="bg-zinc-950/50 border border-zinc-700 p-4 rounded-sm hover:border-zinc-600 transition-colors"
                    >
                      {/* Asteroid Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-cyan-400 font-mono text-xs">
                              [{index + 1}]
                            </span>
                            <span className="text-zinc-300 font-bold text-sm uppercase tracking-wide">
                              {asteroid.name}
                            </span>
                            {asteroid.isPotentiallyHazardous && (
                              <span className="text-[10px] text-yellow-400 border border-yellow-700/50 bg-yellow-950/30 px-2 py-0.5 rounded font-mono">
                                PHA
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Asteroid Details */}
                      <div className="grid grid-cols-2 gap-3 text-[10px] font-mono">
                        <div>
                          <div className="text-zinc-600 mb-1">MAGNITUDE</div>
                          <div className="text-zinc-400 relative group">
                            MAG {asteroid.magnitude.toFixed(1)}
                            {/* Tooltip on magnitude */}
                            <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block bg-zinc-800 border border-zinc-700 p-2 rounded-sm text-[10px] text-zinc-400 w-48 z-10">
                              <div className="font-bold text-cyan-400 mb-1">Magnitude Scale</div>
                              <div className="space-y-0.5">
                                <div>&lt;6: Naked eye</div>
                                <div>6-10: Binoculars</div>
                                <div>10-14: Telescope (8"+)</div>
                                <div>&gt;14: Large scope (12"+)</div>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div>
                          <div className="text-zinc-600 mb-1">EQUIPMENT</div>
                          <div className="text-zinc-400 relative group">
                            {asteroid.equipment}
                            {/* Tooltip on equipment */}
                            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block bg-zinc-800 border border-zinc-700 p-2 rounded-sm text-[10px] text-zinc-400 w-48 z-10">
                              <div className="font-bold text-cyan-400 mb-1">Required Equipment</div>
                              <div>Minimum aperture needed for reliable observation at this magnitude</div>
                            </div>
                          </div>
                        </div>
                        {asteroid.bestViewingTime && (
                          <div className="col-span-2">
                            <div className="text-zinc-600 mb-1">OPTIMAL TIME</div>
                            <div className="text-zinc-400">
                              {asteroid.bestViewingTime.toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </div>
                          </div>
                        )}
                        {asteroid.altitude !== null && (
                          <div>
                            <div className="text-zinc-600 mb-1">ALTITUDE</div>
                            <div className="text-zinc-400">
                              {asteroid.altitude.toFixed(0)}° ABOVE HORIZON
                            </div>
                          </div>
                        )}
                        {asteroid.distance !== null && (
                          <div>
                            <div className="text-zinc-600 mb-1">DISTANCE</div>
                            <div className="text-zinc-400">
                              {asteroid.distance.toFixed(4)} AU
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Info with Magnitude Scale */}
            <div className="mt-6 pt-4 border-t border-zinc-700">
              <div className="bg-zinc-950/50 border border-zinc-700 p-3 rounded-sm mb-4">
                <div className="text-[10px] text-zinc-600 font-mono">
                  ⓘ MAGNITUDE SCALE: Lower values = brighter objects. Naked eye limit ~6.0 mag.
                  Telescope required for objects &gt;10 mag.
                </div>
              </div>

              {/* Observation Tips */}
              <ObservationTips />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
