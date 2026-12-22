import { MapPin, Telescope } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { VisibilitySummary } from "../hooks/useAsteroidVisibility";
import type { ObserverLocation } from "../hooks/useObserverLocation";

import { SkyWatchCardHeader } from "./sky-watch-card-header";

interface SkyWatchCardsProps {
  location: ObserverLocation | null;
  visibilitySummary?: VisibilitySummary | null;
  onLocationRequest: () => void;
  onViewDetails: () => void;
}

export const LocationNotSetCard = ({
  onLocationRequest,
  onViewDetails,
}: {
  onLocationRequest: () => void;
  onViewDetails: () => void;
}) => {
  return (
    <div className="flex flex-col h-full">
      <SkyWatchCardHeader location={null} />

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center space-y-6 py-4">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <Telescope className="h-12 w-12 text-bracket" />
              <div className="absolute -top-1 -right-1 h-3 w-3 bg-bracket rounded-full animate-pulse border border-border"></div>
            </div>
          </div>

          {/* Status Message */}
          <div className="text-center space-y-2">
            <div className="inline-block bg-background/50 px-4 py-2 rounded-sm border border-border">
              <p className="text-muted-foreground text-xs uppercase tracking-wider font-mono">
                Location Required
              </p>
            </div>
            <p className="eyebrow">
              Enable positioning for visibility tracking
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-2">
            <Button
              onClick={onViewDetails}
              className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
            >
              See What's Visible
            </Button>
            <Button
              onClick={onLocationRequest}
              variant="outline"
              className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
            >
              <MapPin className="h-3 w-3 mr-2" />
              Enable Location
            </Button>
          </div>

          {/* Info */}
          <div className="text-center">
            <p className="eyebrow text-[10px]">
              Real-time observable object tracking
            </p>
          </div>
        </div>
    </div>
  );
};

const VisibleObjects = ({
  location,
  visibilitySummary,
  onViewDetails,
}: {
  location: ObserverLocation;
  visibilitySummary: VisibilitySummary;
  onViewDetails: () => void;
}) => {
    if (!visibilitySummary) return null;

    const {
      visibleCount,
      peakViewingStart,
      peakViewingEnd,
      moonPhase,
      moonCondition,
      telescopeCount,
      binocularsCount,
      bestAsteroid,
    } = visibilitySummary;

    return (
      <div className="flex flex-col h-full">
        <SkyWatchCardHeader location={location} />

        {/* Main Content */}
        <div className="flex-1 space-y-4">
          {/* Visible Count */}
          <div className="text-center bg-background/50 border border-border rounded-sm py-4">
            <div className="text-foreground text-3xl font-bold font-mono">
              {visibleCount}
            </div>
            <div className="eyebrow text-[10px] mt-1">
              Objects Observable Tonight
            </div>
          </div>

          {/* Viewing Window */}
          <div className="bg-background/50 px-4 py-3 rounded-sm border border-border">
            <div className="eyebrow text-[10px] mb-1">
              Optimal Viewing Window
            </div>
            <div className="text-foreground font-mono text-xs">
              {peakViewingStart} - {peakViewingEnd}
            </div>
          </div>

          {/* Conditions */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span className="font-mono text-subtle uppercase">Moon:</span>
              <span className="text-muted-foreground">{moonPhase}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="font-mono text-subtle uppercase">Conditions:</span>
              <span className="text-muted-foreground">{moonCondition}</span>
            </div>
          </div>

          {/* Equipment */}
          {(telescopeCount > 0 || binocularsCount > 0) && (
            <div className="bg-background/50 px-4 py-3 rounded-sm border border-border">
              <div className="eyebrow text-[10px] mb-2">
                Equipment Required
              </div>
              <div className="space-y-1 text-xs font-mono">
                {telescopeCount > 0 && (
                  <div className="text-muted-foreground">
                    [{telescopeCount}] TELESCOPE (8"+)
                  </div>
                )}
                {binocularsCount > 0 && (
                  <div className="text-muted-foreground">
                    [{binocularsCount}] BINOCULARS
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CTA */}
          <Button
            onClick={onViewDetails}
            className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
          >
            View Observable Objects
          </Button>

          {/* Best Object */}
          {bestAsteroid && (
            <div className="text-center pt-2 border-t border-border">
              <div className="eyebrow text-[10px] mb-1">
                Primary Target
              </div>
              <div className="text-foreground text-xs font-mono">
                {bestAsteroid.name} 
                <span className="text-subtle ml-2">
                  MAG {bestAsteroid.magnitude.toFixed(1)}
                </span>
                {bestAsteroid.isPotentiallyHazardous && (
                  <span className="ml-2 text-pha text-[10px]">⚠ PHA</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
}

const NoObjectsVisible = ({
  visibilitySummary,
  location,
  onViewDetails,
}: {
  visibilitySummary?: VisibilitySummary | null;
  location: ObserverLocation;
  onViewDetails: () => void;
}) => {
    if (!visibilitySummary) return null;

  const { moonPhase, moonCondition, nextOpportunity } = visibilitySummary;

  return (
    <div className="flex flex-col h-full">
      <SkyWatchCardHeader location={location} />

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center space-y-6">
          {/* Status */}
          <div className="text-center bg-background/50 border border-border rounded-sm py-4">
            <div className="eyebrow">
              No Observable Objects
            </div>
            <div className="eyebrow text-[10px] mt-1">
              Current Viewing Window
            </div>
          </div>

          {/* Next Opportunity */}
          {nextOpportunity && (
            <div className="bg-background/50 px-4 py-3 rounded-sm border border-border">
              <div className="eyebrow text-[10px] mb-2">
                Next Opportunity
              </div>
              <div className="space-y-1">
                <div className="text-muted-foreground font-bold text-sm">
                  {nextOpportunity.date.toUpperCase()}
                </div>
                <div className="text-muted-foreground font-mono text-xs">
                  {nextOpportunity.asteroidName} @ {nextOpportunity.time}
                </div>
                <div className="eyebrow text-[10px]">
                  {nextOpportunity.equipment}
                </div>
              </div>
            </div>
          )}

          {/* CTA */}
          <Button
            onClick={onViewDetails}
            className="w-full font-mono text-xs font-semibold uppercase tracking-wider"
          >
            View 7-Day Forecast
          </Button>

          {/* Conditions */}
          <div className="text-center">
            <div className="eyebrow text-[10px]">
              {moonPhase} - {moonCondition} Conditions
            </div>
          </div>
        </div>
    </div>
  );
};

export const SkyWatchCards = ({
  location,
  visibilitySummary,
  onLocationRequest,
  onViewDetails,
}: SkyWatchCardsProps) => {
  const renderState = () => {
    // State 1: No location set
    if (!location) {
      return <LocationNotSetCard onLocationRequest={onLocationRequest} onViewDetails={onViewDetails} />;
    }
    // State 2: Location set, objects visible
    if (visibilitySummary && visibilitySummary.visibleCount > 0) {
      return <VisibleObjects location={location} visibilitySummary={visibilitySummary} onViewDetails={onViewDetails} />;
    }
    // State 3: Location set, no objects visible
    return <NoObjectsVisible visibilitySummary={visibilitySummary} location={location} onViewDetails={onViewDetails} />;
  };
  return (
    <Card className="p-6">
      {renderState()}
    </Card>
  );
};
