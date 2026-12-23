import { formatDistanceToNow } from 'date-fns';
import { AlertCircle, CheckCircle2, Clock, ExternalLink, MapPin, Radar, Rocket, Telescope } from 'lucide-react';
import { useState } from 'react';

export interface DetectionFacility {
  id: string;
  name: string;
  location: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: 'radar' | 'telescope' | 'survey';
  status: 'active' | 'inactive' | 'maintenance';
  discoveries: number;
  description: string;
  website?: string;
}

export interface DefenseMission {
  id: string;
  name: string;
  agency: string;
  launchDate: string;
  status: 'completed' | 'in-progress' | 'planned';
  target?: string;
  objective: string;
  description: string;
  website?: string;
}

export interface DefenseStats {
  totalDiscoveries: number;
  activeFacilities: number;
  activeMissions: number;
  daysWithoutImpact: number;
  lastDetection: string;
}

interface EarthsShieldProps {
  facilities: DetectionFacility[];
  missions: DefenseMission[];
  stats: DefenseStats;
  className?: string;
}

/**
 * Facility type icons
 */
const facilityIcons = {
  radar: Radar,
  telescope: Telescope,
  survey: Telescope,
} as const;

/**
 * Status colors
 */
const statusColors = {
  active: 'bg-green-500/10 text-green-400 border-green-500/30',
  inactive: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30',
  maintenance: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  completed: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  'in-progress': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  planned: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
} as const;

const statusLabels = {
  active: 'Active',
  inactive: 'Inactive',
  maintenance: 'Maintenance',
  completed: 'Completed',
  'in-progress': 'In Progress',
  planned: 'Planned',
} as const;

export function EarthsShield({ facilities, missions, stats, className = '' }: EarthsShieldProps) {
  const [selectedTab, setSelectedTab] = useState<'facilities' | 'missions' | 'stats'>('stats');

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/30">
            <Radar size={24} className="text-cyan-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight uppercase text-zinc-100">
              Earth's Shield
            </h2>
            <p className="text-sm text-zinc-400">Planetary Defense System</p>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex items-center gap-2 p-1 rounded-lg bg-zinc-900 border border-zinc-800">
          <button
            onClick={() => setSelectedTab('stats')}
            className={`px-4 py-2 rounded text-sm font-semibold uppercase tracking-wider transition-all ${
              selectedTab === 'stats'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
            type="button"
          >
            Stats
          </button>
          <button
            onClick={() => setSelectedTab('facilities')}
            className={`px-4 py-2 rounded text-sm font-semibold uppercase tracking-wider transition-all ${
              selectedTab === 'facilities'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
            type="button"
          >
            Facilities
          </button>
          <button
            onClick={() => setSelectedTab('missions')}
            className={`px-4 py-2 rounded text-sm font-semibold uppercase tracking-wider transition-all ${
              selectedTab === 'missions'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
            type="button"
          >
            Missions
          </button>
        </div>
      </div>

      {/* Stats view */}
      {selectedTab === 'stats' && (
        <div className="space-y-4">
          {/* Hero stat - Days without impact */}
          <div className="relative overflow-hidden rounded-lg border-2 border-green-500/30 bg-gradient-to-br from-green-500/10 to-transparent p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm uppercase tracking-wider text-green-400 mb-2">
                  Days Without Major Impact Event
                </p>
                <p className="text-5xl font-bold text-green-400 mb-2">
                  {stats.daysWithoutImpact.toLocaleString()}
                </p>
                <p className="text-sm text-zinc-400">
                  Last major event: Chelyabinsk meteor (February 15, 2013)
                </p>
              </div>
              <CheckCircle2 size={48} className="text-green-500/30" />
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Total discoveries */}
            <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Telescope size={20} className="text-cyan-400" />
                </div>
                <p className="text-xs uppercase tracking-wider text-zinc-400">
                  Total Discoveries
                </p>
              </div>
              <p className="text-3xl font-bold text-zinc-100">
                {stats.totalDiscoveries.toLocaleString()}
              </p>
              <p className="text-xs text-zinc-500 mt-1">Near-Earth Objects tracked</p>
            </div>

            {/* Active facilities */}
            <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                  <Radar size={20} className="text-green-400" />
                </div>
                <p className="text-xs uppercase tracking-wider text-zinc-400">
                  Active Facilities
                </p>
              </div>
              <p className="text-3xl font-bold text-zinc-100">{stats.activeFacilities}</p>
              <p className="text-xs text-zinc-500 mt-1">Monitoring the sky 24/7</p>
            </div>

            {/* Active missions */}
            <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                  <Rocket size={20} className="text-purple-400" />
                </div>
                <p className="text-xs uppercase tracking-wider text-zinc-400">
                  Defense Missions
                </p>
              </div>
              <p className="text-3xl font-bold text-zinc-100">{stats.activeMissions}</p>
              <p className="text-xs text-zinc-500 mt-1">Active & planned missions</p>
            </div>
          </div>

          {/* Last detection */}
          <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock size={20} className="text-zinc-400" />
              <div>
                <p className="text-sm font-semibold text-zinc-100">Last Detection</p>
                <p className="text-xs text-zinc-500">
                  {formatDistanceToNow(new Date(stats.lastDetection), { addSuffix: true })}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded bg-cyan-500/10 text-cyan-400 text-xs font-bold uppercase border border-cyan-500/30">
              System Active
            </span>
          </div>
        </div>
      )}

      {/* Facilities view */}
      {selectedTab === 'facilities' && (
        <div className="space-y-3">
          {facilities.map((facility) => {
            const Icon = facilityIcons[facility.type];
            return (
              <div
                key={facility.id}
                className="p-4 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-cyan-500/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0">
                      <Icon size={20} className="text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-zinc-100">{facility.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1">
                        <MapPin size={12} />
                        <span>{facility.location}</span>
                        <span className="text-zinc-600">•</span>
                        <span className="uppercase">{facility.type}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase border ${statusColors[facility.status]}`}>
                      {statusLabels[facility.status]}
                    </span>
                    {facility.website && (
                      <a
                        href={facility.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-cyan-400 transition-colors"
                        aria-label={`Visit ${facility.name} website`}
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-sm text-zinc-400 mb-3">{facility.description}</p>

                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Telescope size={12} className="text-zinc-500" />
                    <span className="text-zinc-500">Discoveries:</span>
                    <span className="font-semibold text-zinc-100">
                      {facility.discoveries.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-zinc-500" />
                    <span className="text-zinc-500">
                      {facility.coordinates.lat.toFixed(2)}°, {facility.coordinates.lng.toFixed(2)}°
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {facilities.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
              <AlertCircle size={48} className="mb-3 opacity-50" />
              <p>No detection facilities available</p>
            </div>
          )}
        </div>
      )}

      {/* Missions view */}
      {selectedTab === 'missions' && (
        <div className="space-y-3">
          {missions.map((mission) => (
            <div
              key={mission.id}
              className="p-4 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-cyan-500/30 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0">
                    <Rocket size={20} className="text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-zinc-100">{mission.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1">
                      <span>{mission.agency}</span>
                      {mission.target && (
                        <>
                          <span className="text-zinc-600">•</span>
                          <span>Target: {mission.target}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase border ${statusColors[mission.status]}`}>
                    {statusLabels[mission.status]}
                  </span>
                  {mission.website && (
                    <a
                      href={mission.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-cyan-400 transition-colors"
                      aria-label={`Visit ${mission.name} website`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>

              <p className="text-sm text-zinc-400 mb-3">{mission.description}</p>

              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-500">Objective:</span>
                  <span className="font-semibold text-zinc-100">{mission.objective}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-500">Launch:</span>
                  <span className="font-semibold text-zinc-100">
                    {new Date(mission.launchDate).getFullYear()}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {missions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
              <AlertCircle size={48} className="mb-3 opacity-50" />
              <p>No defense missions available</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
