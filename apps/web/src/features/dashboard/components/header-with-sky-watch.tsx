import { Bell, Satellite, Settings, Telescope } from "lucide-react";
import { useState } from "react";

interface HeaderWithSkyWatchProps {
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
  onSkyWatchClick?: () => void;
  variant?: 'minimal' | 'icon-only' | 'icon-with-label' | 'full-toolbar';
}

export const HeaderWithSkyWatch = ({
  dateRange,
  onSkyWatchClick,
  variant = 'icon-only'
}: HeaderWithSkyWatchProps) => {

  // Variant 1: Minimal - Just icon in top right corner
  if (variant === 'minimal') {
    return (
      <header className="text-left mb-12 relative">
        {/* Sky Watch Icon - Absolute positioned */}
        <button
          onClick={onSkyWatchClick}
          className="absolute top-0 right-0 p-2.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 transition-all group"
          title="Sky Watch - Observable Asteroids"
        >
          <Telescope className="h-5 w-5 text-cyan-400 group-hover:text-cyan-300" />
        </button>

        <div className="flex items-center gap-3 mb-2 pr-16">
          <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-sky-400 flex-shrink-0" />
          <h1 className="text-zinc-100 text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight">
            Near-Earth Objects Monitor
          </h1>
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
  }

  // Variant 2: Icon Only - Inline with title
  if (variant === 'icon-only') {
    return (
      <header className="text-left mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-sky-400 flex-shrink-0" />
          <h1 className="text-zinc-100 text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight flex-1">
            Near-Earth Objects Monitor
          </h1>

          {/* Sky Watch Icon Button - Inline */}
          <button
            onClick={onSkyWatchClick}
            className="p-2.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 transition-all group"
            title="Sky Watch - Observable Asteroids"
          >
            <Telescope className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-400 group-hover:text-cyan-300" />
          </button>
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
  }

  // Variant 3: Icon with Label - Button style
  if (variant === 'icon-with-label') {
    return (
      <header className="text-left mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-sky-400 flex-shrink-0" />
          <h1 className="text-zinc-100 text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight flex-1">
            Near-Earth Objects Monitor
          </h1>

          {/* Sky Watch Button with Label */}
          <button
            onClick={onSkyWatchClick}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 transition-all group"
          >
            <Telescope className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-400 group-hover:text-cyan-300" />
            <span className="text-cyan-400 group-hover:text-cyan-300 font-bold text-xs sm:text-sm uppercase tracking-wider hidden sm:inline">
              Sky Watch
            </span>
          </button>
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
  }

  // Variant 4: Full Toolbar - Multiple action buttons
  if (variant === 'full-toolbar') {
    return (
      <header className="text-left mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Satellite className="h-8 w-8 sm:h-10 sm:w-10 text-sky-400 flex-shrink-0" />
          <h1 className="text-zinc-100 text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight flex-1">
            Near-Earth Objects Monitor
          </h1>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            {/* Notifications */}
            <button
              className="p-2 rounded-lg bg-zinc-800/50 hover:bg-zinc-700/50 border-2 border-zinc-700 hover:border-zinc-600 transition-all group relative"
              title="Notifications"
            >
              <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-400 group-hover:text-zinc-300" />
              <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full border border-zinc-950"></span>
            </button>

            {/* Sky Watch - Highlighted */}
            <button
              onClick={onSkyWatchClick}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 transition-all group"
            >
              <Telescope className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-400 group-hover:text-cyan-300" />
              <span className="text-cyan-400 group-hover:text-cyan-300 font-bold text-xs uppercase tracking-wider hidden sm:inline">
                Sky Watch
              </span>
            </button>

            {/* Settings */}
            <button
              className="p-2 rounded-lg bg-zinc-800/50 hover:bg-zinc-700/50 border-2 border-zinc-700 hover:border-zinc-600 transition-all group"
              title="Settings"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-400 group-hover:text-zinc-300" />
            </button>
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
  }

  return null;
};
