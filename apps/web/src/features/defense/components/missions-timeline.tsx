import { format, formatDistanceToNow } from 'date-fns';
import { AlertCircle, Calendar, CheckCircle2, ChevronDown, ChevronUp, Clock, ExternalLink, Newspaper, Rocket } from 'lucide-react';
import { useState } from 'react';

export interface MissionUpdate {
  id: string;
  date: string;
  type: 'milestone' | 'news' | 'status-change';
  title: string;
  description: string;
  source?: string;
  url?: string;
}

export interface DefenseMission {
  id: string;
  name: string;
  agency: string;
  launchDate: string;
  endDate?: string;
  status: 'completed' | 'in-progress' | 'planned';
  target?: string;
  objective: string;
  description: string;
  website?: string;
  imageUrl?: string;
  updates: MissionUpdate[];
}

interface MissionsTimelineProps {
  missions: DefenseMission[];
  className?: string;
}

/**
 * Status configurations
 */
const statusConfig = {
  completed: {
    color: 'text-green-400',
    bg: 'bg-green-500/10',
    border: 'border-green-500/30',
    icon: CheckCircle2,
    label: 'Completed',
  },
  'in-progress': {
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
    icon: Clock,
    label: 'In Progress',
  },
  planned: {
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/30',
    icon: AlertCircle,
    label: 'Planned',
  },
} as const;

/**
 * Update type configurations
 */
const updateTypeConfig = {
  milestone: {
    color: 'text-cyan-400',
    icon: CheckCircle2,
    label: 'Milestone',
  },
  news: {
    color: 'text-blue-400',
    icon: Newspaper,
    label: 'News',
  },
  'status-change': {
    color: 'text-purple-400',
    icon: AlertCircle,
    label: 'Status Change',
  },
} as const;

export function MissionsTimeline({ missions, className = '' }: MissionsTimelineProps) {
  const [expandedMission, setExpandedMission] = useState<string | null>(null);
  const [showAllUpdates, setShowAllUpdates] = useState<Record<string, boolean>>({});

  // Sort missions by launch date
  const sortedMissions = [...missions].sort((a, b) =>
    new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime()
  );

  // Find today's position
  const today = new Date();
  const todayTime = today.getTime();

  // Split missions into past, current, and future
  const pastMissions = sortedMissions.filter(m => m.status === 'completed');
  const currentMissions = sortedMissions.filter(m => m.status === 'in-progress');
  const futureMissions = sortedMissions.filter(m => m.status === 'planned');

  const toggleMission = (missionId: string) => {
    setExpandedMission(expandedMission === missionId ? null : missionId);
  };

  const toggleUpdates = (missionId: string) => {
    setShowAllUpdates(prev => ({
      ...prev,
      [missionId]: !prev[missionId],
    }));
  };

  const renderMission = (mission: DefenseMission, isPast: boolean, isFuture: boolean) => {
    const config = statusConfig[mission.status];
    const StatusIcon = config.icon;
    const isExpanded = expandedMission === mission.id;
    const showingAllUpdates = showAllUpdates[mission.id] || false;

    // Sort updates by date (newest first)
    const sortedUpdates = [...mission.updates].sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const latestUpdate = sortedUpdates[0];
    const displayedUpdates = showingAllUpdates ? sortedUpdates : sortedUpdates.slice(0, 3);

    return (
      <div
        key={mission.id}
        className={`relative ${isPast ? 'opacity-60 hover:opacity-100' : ''} transition-opacity`}
      >
        {/* Timeline dot and line */}
        <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center">
          <div className={`h-4 w-4 rounded-full border-2 ${config.border} ${config.bg} z-10 mt-6`}>
            <StatusIcon size={8} className={`${config.color} m-auto mt-0.5`} />
          </div>
          <div className="flex-1 w-0.5 bg-zinc-800 mt-2" />
        </div>

        {/* Mission card */}
        <div className="ml-8 mb-8">
          <button
            onClick={() => toggleMission(mission.id)}
            className="w-full text-left"
            type="button"
          >
            <div className={`p-4 rounded-lg border ${config.border} ${config.bg} hover:border-cyan-500/50 transition-all group`}>
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3 flex-1">
                  <div className={`h-12 w-12 rounded-full ${config.bg} flex items-center justify-center border ${config.border} flex-shrink-0`}>
                    <Rocket size={24} className={config.color} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-zinc-100 group-hover:text-cyan-400 transition-colors">
                      {mission.name}
                    </h3>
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

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase border ${config.border} ${config.color}`}>
                    {config.label}
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={16} className="text-zinc-400" />
                  ) : (
                    <ChevronDown size={16} className="text-zinc-400" />
                  )}
                </div>
              </div>

              {/* Quick info */}
              <div className="flex items-center gap-4 text-xs text-zinc-400 mb-2">
                <div className="flex items-center gap-1.5">
                  <Calendar size={12} />
                  <span>Launch: {format(new Date(mission.launchDate), 'MMM d, yyyy')}</span>
                </div>
                {mission.endDate && (
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 size={12} />
                    <span>End: {format(new Date(mission.endDate), 'MMM d, yyyy')}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-sm text-zinc-300 mb-3">{mission.description}</p>

              {/* Latest update badge */}
              {latestUpdate && !isExpanded && (
                <div className="flex items-center gap-2 text-xs">
                  <Newspaper size={12} className="text-blue-400" />
                  <span className="text-zinc-500">Latest:</span>
                  <span className="text-zinc-400">{latestUpdate.title}</span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-zinc-500">{formatDistanceToNow(new Date(latestUpdate.date), { addSuffix: true })}</span>
                </div>
              )}
            </div>
          </button>

          {/* Expanded details */}
          {isExpanded && (
            <div className="mt-3 space-y-3">
              {/* Mission details */}
              <div className={`p-4 rounded-lg border ${config.border} bg-zinc-900`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                    Mission Details
                  </h4>
                  {mission.website && (
                    <a
                      href={mission.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>Official Site</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Objective</p>
                    <p className="text-zinc-100 font-semibold">{mission.objective}</p>
                  </div>
                  {mission.target && (
                    <div>
                      <p className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Target</p>
                      <p className="text-zinc-100 font-semibold">{mission.target}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Updates timeline */}
              {mission.updates.length > 0 && (
                <div className={`p-4 rounded-lg border ${config.border} bg-zinc-900`}>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Mission Updates ({mission.updates.length})
                    </h4>
                    {mission.updates.length > 3 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleUpdates(mission.id);
                        }}
                        className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                        type="button"
                      >
                        {showingAllUpdates ? 'Show Less' : `Show All (${mission.updates.length})`}
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {displayedUpdates.map((update) => {
                      const updateConfig = updateTypeConfig[update.type];
                      const UpdateIcon = updateConfig.icon;

                      return (
                        <div key={update.id} className="flex gap-3">
                          <div className="flex-shrink-0 mt-1">
                            <div className={`h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center`}>
                              <UpdateIcon size={12} className={updateConfig.color} />
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm font-semibold text-zinc-100">{update.title}</p>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${updateConfig.color}`}>
                                {updateConfig.label}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mb-1">{update.description}</p>
                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                              <span>{format(new Date(update.date), 'MMM d, yyyy')}</span>
                              {update.source && (
                                <>
                                  <span className="text-zinc-700">•</span>
                                  <span>{update.source}</span>
                                </>
                              )}
                              {update.url && (
                                <a
                                  href={update.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span>Read more</span>
                                  <ExternalLink size={10} />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/30">
            <Rocket size={24} className="text-purple-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight uppercase text-zinc-100">
              Planetary Defense Missions
            </h2>
            <p className="text-sm text-zinc-400">
              {missions.length} missions • {currentMissions.length} active • {futureMissions.length} planned
            </p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Past missions */}
        {pastMissions.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4 ml-8">
              <div className="h-px flex-1 bg-zinc-800" />
              <span className="text-xs uppercase tracking-wider text-zinc-500 px-3">
                Completed Missions
              </span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>
            {pastMissions.map(mission => renderMission(mission, true, false))}
          </div>
        )}

        {/* Today marker */}
        <div className="relative mb-8">
          <div className="absolute left-0 right-0 flex items-center">
            <div className="h-8 w-8 rounded-full bg-cyan-500/20 border-2 border-cyan-500 flex items-center justify-center z-10 animate-pulse">
              <div className="h-3 w-3 rounded-full bg-cyan-500" />
            </div>
            <div className="h-px flex-1 bg-cyan-500/30 ml-2" />
          </div>
          <div className="ml-10 mt-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Today • {format(today, 'MMMM d, yyyy')}
            </span>
          </div>
        </div>

        {/* Current missions */}
        {currentMissions.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4 ml-8">
              <div className="h-px flex-1 bg-zinc-800" />
              <span className="text-xs uppercase tracking-wider text-cyan-400 px-3">
                Active Missions
              </span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>
            {currentMissions.map(mission => renderMission(mission, false, false))}
          </div>
        )}

        {/* Future missions */}
        {futureMissions.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4 ml-8">
              <div className="h-px flex-1 bg-zinc-800" />
              <span className="text-xs uppercase tracking-wider text-purple-400 px-3">
                Planned Missions
              </span>
              <div className="h-px flex-1 bg-zinc-800" />
            </div>
            {futureMissions.map(mission => renderMission(mission, false, true))}
          </div>
        )}

        {/* Empty state */}
        {missions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
            <AlertCircle size={48} className="mb-3 opacity-50" />
            <p>No missions available</p>
          </div>
        )}
      </div>
    </div>
  );
}
