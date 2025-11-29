import { MapPin, Telescope } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// types for our component props

interface ObserverLocation {
  latitude: number;
  longitude: number;
}

interface VisibleAsteroid {
  id: string;
  name: string;
  magnitude: number;
  isPotentiallyHazardous: boolean;
}

interface VisibilitySummary {
  visibleCount: number;
  peakViewingStart: string; // e.g. "9:30 PM"
  peakViewingEnd: string; // e.g. "11:00 PM"
  moonPhase: string; // e.g. "🌖 78%"
  moonCondition: string; // e.g. "Moderate glare"
  telescopeCount: number;
  binocularsCounty: number;
  bestAsteroid: VisibleAsteroid;
  nextOpportunity: {
    date: string; // e.g., "Tomorrow, Nov 29"
    asteroidName: string;
    time: string;
    equipment: string;
  };
}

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
       {/* Header */}
       <div className="mb-6 pb-4 border-b-2 border-zinc-700">
          <div className="flex items-center gap-2">
            <Telescope className="h-4 w-4 text-cyan-400" />
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Observatory Visibility Scanner
            </h3>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center space-y-6 py-4">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <Telescope className="h-12 w-12 text-cyan-400/30" />
              <div className="absolute -top-1 -right-1 h-3 w-3 bg-yellow-500 rounded-full animate-pulse border border-zinc-950"></div>
            </div>
          </div>

          {/* Status Message */}
          <div className="text-center space-y-2">
            <div className="inline-block bg-zinc-900/50 px-4 py-2 rounded-sm border border-zinc-700">
              <p className="text-zinc-400 text-xs uppercase tracking-wider font-mono">
                Location Required
              </p>
            </div>
            <p className="text-zinc-500 text-xs uppercase tracking-wider">
              Enable positioning for visibility tracking
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-2">
            <Button
              onClick={onViewDetails}
              className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors border border-cyan-500/50"
            >
              See What's Visible
            </Button>
            <Button
              onClick={onLocationRequest}
              variant="outline"
              className="w-full border-zinc-600 hover:border-cyan-500/50 text-zinc-300 hover:text-cyan-400 font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors"
            >
              <MapPin className="h-3 w-3 mr-2" />
              Enable Location
            </Button>
          </div>

          {/* Info */}
          <div className="text-center">
            <p className="text-zinc-600 text-[10px] uppercase tracking-wider font-mono">
              Real-time observable object tracking
            </p>
          </div>
        </div>
    </div>
  );
};

const VisibleObjects=({location, visibilitySummary, }: VisibilitySummary, onViewDetails: () => void) => {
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

    // Format coordinates
    const formatCoords = (lat: number, lon: number) => {
      const latDir = lat >= 0 ? "N" : "S";
      const lonDir = lon >= 0 ? "E" : "W";
      return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lon).toFixed(4)}°${lonDir}`;
    };

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="mb-6 pb-4 border-b-2 border-zinc-700">
          <div className="flex items-center gap-2 mb-1">
            <Telescope className="h-4 w-4 text-cyan-400" />
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Observatory Visibility Scanner
            </h3>
          </div>

          {/* Location Status - Updated to match sheet styling */}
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
              GRID: {location ? formatCoords(location.latitude, location.longitude) : 'N/A'}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-4">
          {/* Visible Count */}
          <div className="text-center bg-cyan-950/30 border border-cyan-700/50 rounded-sm py-4">
            <div className="text-cyan-400 text-3xl font-bold font-mono">
              {visibleCount}
            </div>
            <div className="text-zinc-500 text-[10px] uppercase tracking-wider mt-1">
              Objects Observable Tonight
            </div>
          </div>

          {/* Viewing Window */}
          <div className="bg-zinc-900/50 px-4 py-3 rounded-sm border border-zinc-700">
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">
              Optimal Viewing Window
            </div>
            <div className="text-zinc-300 font-mono text-xs">
              {peakViewingStart} - {peakViewingEnd}
            </div>
          </div>

          {/* Conditions */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-zinc-500 uppercase">Moon:</span>
              <span className="text-zinc-300">{moonPhase}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-zinc-500 uppercase">Conditions:</span>
              <span className="text-zinc-400">{moonCondition}</span>
            </div>
          </div>

          {/* Equipment */}
          {(telescopeCount > 0 || binocularsCount > 0) && (
            <div className="bg-zinc-900/50 px-4 py-3 rounded-sm border border-zinc-700">
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-2">
                Equipment Required
              </div>
              <div className="space-y-1 text-xs font-mono">
                {telescopeCount > 0 && (
                  <div className="text-zinc-400">
                    [{telescopeCount}] TELESCOPE (8"+)
                  </div>
                )}
                {binocularsCount > 0 && (
                  <div className="text-zinc-400">
                    [{binocularsCount}] BINOCULARS
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CTA */}
          <Button
            onClick={onViewDetails}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors border border-cyan-500/50"
          >
            View Observable Objects
          </Button>

          {/* Best Object */}
          {bestAsteroid && (
            <div className="text-center pt-2 border-t border-zinc-700">
              <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">
                Primary Target
              </div>
              <div className="text-zinc-300 text-xs font-mono">
                {bestAsteroid.name} 
                <span className="text-zinc-500 ml-2">
                  MAG {bestAsteroid.magnitude.toFixed(1)}
                </span>
                {bestAsteroid.isPotentiallyHazardous && (
                  <span className="ml-2 text-yellow-400 text-[10px]">⚠ PHA</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
}

const NoObjectsVisible = ({visibilitySummary, location, onViewDetails}) => {
    if (!visibilitySummary) return null;

  const { moonPhase, moonCondition, nextOpportunity } = visibilitySummary;

  // Format coordinates
  const formatCoords = (lat: number, lon: number) => {
    const latDir = lat >= 0 ? "N" : "S";
    const lonDir = lon >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lon).toFixed(4)}°${lonDir}`;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header with Location */}
      <div className="mb-6 pb-4 border-b-2 border-zinc-700">
          <div className="flex items-center gap-2 mb-1">
            <Telescope className="h-4 w-4 text-cyan-400" />
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Observatory Visibility Scanner
            </h3>
          </div>

          {/* Location Status - Updated to match sheet styling */}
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
              GRID: {location ? formatCoords(location.latitude, location.longitude) : 'N/A'}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center space-y-6">
          {/* Status */}
          <div className="text-center bg-zinc-900/50 border border-zinc-700 rounded-sm py-4">
            <div className="text-zinc-500 text-xs uppercase tracking-wider font-mono">
              No Observable Objects
            </div>
            <div className="text-zinc-600 text-[10px] uppercase tracking-wider mt-1">
              Current Viewing Window
            </div>
          </div>

          {/* Next Opportunity */}
          {nextOpportunity && (
            <div className="bg-zinc-900/50 px-4 py-3 rounded-sm border border-cyan-700/50">
              <div className="text-[10px] text-cyan-500 uppercase tracking-wider mb-2">
                Next Opportunity
              </div>
              <div className="space-y-1">
                <div className="text-zinc-300 font-bold text-sm">
                  {nextOpportunity.date.toUpperCase()}
                </div>
                <div className="text-zinc-400 font-mono text-xs">
                  {nextOpportunity.asteroidName} @ {nextOpportunity.time}
                </div>
                <div className="text-zinc-500 text-[10px] uppercase tracking-wider">
                  {nextOpportunity.equipment}
                </div>
              </div>
            </div>
          )}

          {/* CTA */}
          <Button
            onClick={onViewDetails}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold uppercase tracking-wider text-xs py-2 rounded-sm transition-colors border border-cyan-500/50"
          >
            View 7-Day Forecast
          </Button>

          {/* Conditions */}
          <div className="text-center">
            <div className="text-zinc-600 text-[10px] uppercase tracking-wider font-mono">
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
    <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
      {renderState()}
    </Card>
  );
};
