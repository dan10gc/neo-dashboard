import { Bell, ChevronDown, MapPin, Satellite, Settings, Telescope } from "lucide-react";
import { useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface HeaderWithLocationProps {
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
  locationStatus?: 'not-set' | 'granted' | 'denied';
  location?: {
    city: string;
    lat: number;
    lon: number;
  };
  notificationCount?: number;
  onLocationClick?: () => void;
  onNotificationsClick?: () => void;
  onSkyWatchClick?: () => void;
  onSettingsClick?: () => void;
}

export const HeaderWithLocation = ({
  dateRange,
  locationStatus = 'not-set',
  location,
  notificationCount = 0,
  onLocationClick,
  onNotificationsClick,
  onSkyWatchClick,
  onSettingsClick,
}: HeaderWithLocationProps) => {

  return (
    <header className="text-left mb-12">
      <div className="flex items-center gap-3 mb-2">
        <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-sky-400 flex-shrink-0" />
        <h1 className="text-zinc-100 text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight flex-1">
          Near-Earth Objects Monitor
        </h1>

        {/* Location Display */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onLocationClick}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all group ${
                  locationStatus === 'granted'
                    ? 'bg-green-500/10 border-green-500/30 hover:border-green-500/50'
                    : locationStatus === 'denied'
                    ? 'bg-red-500/10 border-red-500/30 hover:border-red-500/50'
                    : 'bg-zinc-800/50 border-zinc-700 hover:border-zinc-600'
                }`}
              >
                <MapPin
                  className={`h-4 w-4 ${
                    locationStatus === 'granted'
                      ? 'text-green-400'
                      : locationStatus === 'denied'
                      ? 'text-red-400'
                      : 'text-zinc-500'
                  }`}
                />
                <span
                  className={`text-xs font-bold uppercase tracking-wider hidden sm:inline ${
                    locationStatus === 'granted'
                      ? 'text-green-400'
                      : locationStatus === 'denied'
                      ? 'text-red-400'
                      : 'text-zinc-500'
                  }`}
                >
                  {locationStatus === 'granted' && location
                    ? location.city.split(',')[0] // Show just city name
                    : locationStatus === 'denied'
                    ? 'Denied'
                    : 'Set Location'}
                </span>
                <ChevronDown className="h-3 w-3 text-zinc-500" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="bg-zinc-900 border-2 border-zinc-700 text-zinc-100 font-mono text-xs">
              {locationStatus === 'granted' && location ? (
                <div>
                  <div className="font-bold text-green-400 mb-1">{location.city}</div>
                  <div className="text-zinc-400">
                    {location.lat.toFixed(4)}°, {location.lon.toFixed(4)}°
                  </div>
                  <div className="text-zinc-500 mt-1 text-[10px]">Click to change</div>
                </div>
              ) : locationStatus === 'denied' ? (
                <div className="text-red-400">Location access denied. Click to enable.</div>
              ) : (
                <div className="text-zinc-400">Set your location to see observable asteroids</div>
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onNotificationsClick}
                  className="p-2 rounded-lg bg-zinc-800/50 hover:bg-zinc-700/50 border-2 border-zinc-700 hover:border-zinc-600 transition-all group relative"
                >
                  <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-400 group-hover:text-zinc-300" />
                  {notificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full border-2 border-zinc-950 flex items-center justify-center text-[10px] font-bold text-white">
                      {notificationCount > 9 ? '9+' : notificationCount}
                    </span>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-zinc-900 border-2 border-zinc-700 text-zinc-100 font-mono text-xs">
                <div>
                  {notificationCount > 0 ? (
                    <span className="text-red-400 font-bold">{notificationCount} new notifications</span>
                  ) : (
                    <span className="text-zinc-400">No new notifications</span>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Sky Watch - Highlighted */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onSkyWatchClick}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 transition-all group"
                >
                  <Telescope className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-400 group-hover:text-cyan-300" />
                  <span className="text-cyan-400 group-hover:text-cyan-300 font-bold text-xs uppercase tracking-wider hidden sm:inline">
                    Sky Watch
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-zinc-900 border-2 border-cyan-700 text-zinc-100 font-mono text-xs">
                <div className="text-cyan-400 font-bold mb-1">Sky Watch</div>
                <div className="text-zinc-400">See which asteroids are visible from your location</div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Settings */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onSettingsClick}
                  className="p-2 rounded-lg bg-zinc-800/50 hover:bg-zinc-700/50 border-2 border-zinc-700 hover:border-zinc-600 transition-all group"
                >
                  <Settings className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-400 group-hover:text-zinc-300" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-zinc-900 border-2 border-zinc-700 text-zinc-100 font-mono text-xs">
                <div className="text-zinc-400">Settings - Customize your experience</div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <p className="text-zinc-400 text-sm uppercase tracking-wider">
        Real-time asteroid tracking powered by NASA API
      </p>

      <div className="mt-4 flex gap-3 flex-wrap">
        <div className="inline-block bg-zinc-800/50 px-4 py-2 rounded-sm border-2 border-zinc-700 text-zinc-400 uppercase text-xs tracking-wider font-bold">
          TRACKING:{" "}
          {dateRange.startDate &&
            new Date(dateRange.startDate)
              .toLocaleDateString("en-US", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
              .replace(",", "")
              .toUpperCase()}{" "}
          -{" "}
          {dateRange.endDate &&
            new Date(dateRange.endDate)
              .toLocaleDateString("en-US", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
              .replace(",", "")
              .toUpperCase()}
        </div>
        <div className="inline-block bg-zinc-800/50 px-4 py-2 rounded-sm border-2 border-cyan-700/50 text-cyan-400 uppercase text-xs tracking-wider font-bold">
          UPCOMING APPROACHES
        </div>
        <div className="inline-block bg-zinc-800/50 px-4 py-2 rounded-sm border-2 border-green-700/50 text-green-400 uppercase text-xs tracking-wider font-bold">
          <span className="animate-pulse">●</span> LIVE
        </div>
      </div>
    </header>
  );
};
