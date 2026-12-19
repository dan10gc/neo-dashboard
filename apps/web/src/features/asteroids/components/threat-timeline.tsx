import { format, formatDistanceToNow } from 'date-fns';
import { AlertTriangle, Calendar, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface ThreatEvent {
  id: string;
  asteroidName: string;
  date: string; // ISO date string
  missDistance: {
    value: number;
    unit: 'km' | 'LD' | 'AU';
  };
  size: {
    min: number;
    max: number;
    unit: 'meters' | 'kilometers';
  };
  isPotentiallyHazardous: boolean;
  threatLevel: 'safe' | 'monitor' | 'concern' | 'warning' | 'critical';
}

type ZoomLevel = 'year' | 'month' | 'week' | 'day';

interface ThreatTimelineProps {
  events: ThreatEvent[];
  initialZoom?: ZoomLevel;
  className?: string;
}

/**
 * Threat level color mapping
 */
const threatColors = {
  safe: 'bg-green-500/20 border-green-500 hover:bg-green-500/30',
  monitor: 'bg-blue-500/20 border-blue-500 hover:bg-blue-500/30',
  concern: 'bg-yellow-500/20 border-yellow-500 hover:bg-yellow-500/30',
  warning: 'bg-orange-500/20 border-orange-500 hover:bg-orange-500/30',
  critical: 'bg-red-500/20 border-red-500 hover:bg-red-500/30',
} as const;

const threatLabels = {
  safe: 'Safe',
  monitor: 'Monitor',
  concern: 'Concern',
  warning: 'Warning',
  critical: 'Critical',
} as const;

/**
 * Convert miss distance to a comparable value in km
 */
function normalizeDistance(distance: { value: number; unit: string }): number {
  switch (distance.unit) {
    case 'km':
      return distance.value;
    case 'LD': // Lunar Distance = ~384,400 km
      return distance.value * 384400;
    case 'AU': // Astronomical Unit = ~149,597,871 km
      return distance.value * 149597871;
    default:
      return distance.value;
  }
}

/**
 * Format distance for display
 */
function formatDistance(distance: { value: number; unit: string }): string {
  const formatted = distance.value.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });
  return `${formatted} ${distance.unit}`;
}

/**
 * Format size for display
 */
function formatSize(size: { min: number; max: number; unit: string }): string {
  const avg = (size.min + size.max) / 2;
  return `~${avg.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${size.unit}`;
}

export function ThreatTimeline({
  events,
  initialZoom = 'year',
  className = '',
}: ThreatTimelineProps) {
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(initialZoom);
  const [selectedEvent, setSelectedEvent] = useState<ThreatEvent | null>(null);
  const [hoveredEvent, setHoveredEvent] = useState<string | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  // Sort events by date
  const sortedEvents = [...events].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Find today's position
  const today = new Date();
  const todayTime = today.getTime();

  // Calculate date range
  const firstEventDate = sortedEvents.length > 0
    ? new Date(sortedEvents[0].date)
    : new Date(today.getFullYear() - 1, 0, 1);
  const lastEventDate = sortedEvents.length > 0
    ? new Date(sortedEvents[sortedEvents.length - 1].date)
    : new Date(today.getFullYear() + 1, 11, 31);

  // Calculate timeline dimensions based on zoom level
  const pixelsPerDay = {
    year: 0.5,   // Wide view: 182.5px per year
    month: 2,    // 60px per month
    week: 10,    // 70px per week
    day: 50,     // 50px per day
  }[zoomLevel];

  const timelineStartTime = firstEventDate.getTime();
  const timelineEndTime = lastEventDate.getTime();
  const totalDays = (timelineEndTime - timelineStartTime) / (1000 * 60 * 60 * 24);
  const timelineWidth = Math.max(totalDays * pixelsPerDay, 1000); // Minimum 1000px

  // Calculate position for a given date
  const getPositionForDate = (date: Date): number => {
    const time = date.getTime();
    const daysSinceStart = (time - timelineStartTime) / (1000 * 60 * 60 * 24);
    return daysSinceStart * pixelsPerDay;
  };

  // Scroll to today on mount and zoom change
  useEffect(() => {
    if (timelineRef.current) {
      const todayPosition = getPositionForDate(today);
      const containerWidth = timelineRef.current.offsetWidth;
      timelineRef.current.scrollLeft = todayPosition - containerWidth / 2;
    }
  }, [zoomLevel]);

  const handleZoomIn = () => {
    const levels: ZoomLevel[] = ['year', 'month', 'week', 'day'];
    const currentIndex = levels.indexOf(zoomLevel);
    if (currentIndex < levels.length - 1) {
      setZoomLevel(levels[currentIndex + 1]);
    }
  };

  const handleZoomOut = () => {
    const levels: ZoomLevel[] = ['year', 'month', 'week', 'day'];
    const currentIndex = levels.indexOf(zoomLevel);
    if (currentIndex > 0) {
      setZoomLevel(levels[currentIndex - 1]);
    }
  };

  const scrollToToday = () => {
    if (timelineRef.current) {
      const todayPosition = getPositionForDate(today);
      const containerWidth = timelineRef.current.offsetWidth;
      timelineRef.current.scrollTo({
        left: todayPosition - containerWidth / 2,
        behavior: 'smooth',
      });
    }
  };

  const todayPosition = getPositionForDate(today);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold tracking-tight uppercase text-zinc-100">
            Threat Timeline
          </h2>

          <div className="flex items-center gap-2 px-3 py-1 rounded bg-zinc-800">
            <Calendar size={14} className="text-zinc-400" />
            <span className="text-xs uppercase tracking-wider text-zinc-400">
              {sortedEvents.length} Events
            </span>
          </div>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={scrollToToday}
            className="px-3 py-1.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-xs uppercase tracking-wider transition-colors border border-cyan-500/30"
            type="button"
          >
            Today
          </button>

          <div className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800">
            <button
              onClick={handleZoomOut}
              disabled={zoomLevel === 'year'}
              className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Zoom out"
              type="button"
            >
              <ZoomOut size={14} />
            </button>

            <span className="text-xs uppercase tracking-wider text-zinc-400 px-2 min-w-[60px] text-center">
              {zoomLevel}
            </span>

            <button
              onClick={handleZoomIn}
              disabled={zoomLevel === 'day'}
              className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Zoom in"
              type="button"
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Timeline container */}
      <div className="relative">
        <div
          ref={timelineRef}
          className="relative overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-zinc-900 pb-4"
          style={{ height: '200px' }}
        >
          <div
            className="relative"
            style={{ width: `${timelineWidth}px`, height: '160px' }}
          >
            {/* Timeline base line */}
            <div className="absolute top-20 left-0 right-0 h-0.5 bg-zinc-800" />

            {/* Today marker */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-cyan-500 z-20"
              style={{ left: `${todayPosition}px` }}
            >
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="h-3 w-3 rounded-full bg-cyan-500 animate-pulse" />
                <span className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold mt-1 whitespace-nowrap">
                  TODAY
                </span>
              </div>
            </div>

            {/* Events */}
            {sortedEvents.map((event) => {
              const position = getPositionForDate(new Date(event.date));
              const isPast = new Date(event.date) < today;
              const isHovered = hoveredEvent === event.id;
              const isSelected = selectedEvent?.id === event.id;

              return (
                <button
                  key={event.id}
                  className={`
                    absolute top-1/2 -translate-y-1/2 -translate-x-1/2
                    flex flex-col items-center gap-1 cursor-pointer
                    transition-all duration-200
                    ${isHovered || isSelected ? 'z-10 scale-110' : 'z-0'}
                  `}
                  style={{ left: `${position}px` }}
                  onClick={() => setSelectedEvent(event)}
                  onMouseEnter={() => setHoveredEvent(event.id)}
                  onMouseLeave={() => setHoveredEvent(null)}
                  type="button"
                  aria-label={`${event.asteroidName} - ${format(new Date(event.date), 'MMM d, yyyy')}`}
                >
                  {/* Event dot */}
                  <div
                    className={`
                      h-3 w-3 rounded-full border-2 transition-all
                      ${threatColors[event.threatLevel]}
                      ${isPast ? 'opacity-50' : 'opacity-100'}
                      ${isHovered || isSelected ? 'scale-150' : 'scale-100'}
                    `}
                  >
                    {event.isPotentiallyHazardous && (
                      <AlertTriangle size={8} className="text-red-400 absolute -top-1 -right-1" />
                    )}
                  </div>

                  {/* Event label (shown on hover or selection) */}
                  {(isHovered || isSelected) && (
                    <div className="absolute top-8 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 shadow-lg min-w-[150px]">
                      <p className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                        {event.asteroidName}
                      </p>
                      <p className="text-[10px] text-zinc-400 whitespace-nowrap">
                        {format(new Date(event.date), 'MMM d, yyyy')}
                      </p>
                      <p className="text-[10px] text-zinc-500 whitespace-nowrap">
                        {formatDistance(event.missDistance)}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected event details */}
      {selectedEvent && (
        <div className={`p-4 rounded-lg border-2 ${threatColors[selectedEvent.threatLevel]}`}>
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-lg font-bold text-zinc-100">{selectedEvent.asteroidName}</h3>
              <p className="text-sm text-zinc-400">
                {format(new Date(selectedEvent.date), 'MMMM d, yyyy')} • {formatDistanceToNow(new Date(selectedEvent.date), { addSuffix: true })}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 rounded text-xs font-bold uppercase border ${threatColors[selectedEvent.threatLevel]}`}>
                {threatLabels[selectedEvent.threatLevel]}
              </span>
              {selectedEvent.isPotentiallyHazardous && (
                <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-red-500/20 text-red-400 border border-red-500">
                  PHA
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Miss Distance</p>
              <p className="text-sm font-semibold text-zinc-100">{formatDistance(selectedEvent.missDistance)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Size</p>
              <p className="text-sm font-semibold text-zinc-100">{formatSize(selectedEvent.size)}</p>
            </div>
          </div>

          <button
            onClick={() => setSelectedEvent(null)}
            className="mt-3 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            type="button"
          >
            Close
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs">
        <span className="text-zinc-500 uppercase tracking-wider">Threat Level:</span>
        {Object.entries(threatLabels).map(([level, label]) => (
          <div key={level} className="flex items-center gap-1.5">
            <div className={`h-2 w-2 rounded-full ${threatColors[level as keyof typeof threatColors].split(' ')[0]}`} />
            <span className="text-zinc-400">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
