import { Calendar, ExternalLink, Gauge, Ruler, Star, Target } from 'lucide-react';

export interface AsteroidData {
  id: string;
  name: string;
  designation: string;
  size: {
    min: number;
    max: number;
    unit: 'meters' | 'kilometers';
  };
  velocity: {
    value: number;
    unit: 'km/s' | 'km/h';
  };
  closeApproachDate: string;
  missDistance: {
    value: number;
    unit: 'km' | 'AU' | 'LD';
  };
  isPotentiallyHazardous: boolean;
  absoluteMagnitude: number;
  discoveryDate: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  funFact?: string;
  comparisonSize?: string;
}

interface AsteroidCardProps {
  asteroid: AsteroidData;
  onClose?: () => void;
  className?: string;
}

const rarityConfig = {
  common: {
    color: 'text-zinc-400 border-zinc-700 bg-zinc-800/50',
    label: 'COMMON',
    glow: 'shadow-zinc-500/20',
  },
  uncommon: {
    color: 'text-green-400 border-green-500/30 bg-green-500/10',
    label: 'UNCOMMON',
    glow: 'shadow-green-500/20',
  },
  rare: {
    color: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    label: 'RARE',
    glow: 'shadow-blue-500/20',
  },
  epic: {
    color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    label: 'EPIC',
    glow: 'shadow-purple-500/20',
  },
  legendary: {
    color: 'text-orange-400 border-orange-500/30 bg-orange-500/10',
    label: 'LEGENDARY',
    glow: 'shadow-orange-500/30',
  },
};

export function AsteroidCard({ asteroid, onClose, className = '' }: AsteroidCardProps) {
  const rarity = rarityConfig[asteroid.rarity];
  const avgSize =
    asteroid.size.unit === 'kilometers'
      ? ((asteroid.size.min + asteroid.size.max) / 2).toFixed(2)
      : Math.round((asteroid.size.min + asteroid.size.max) / 2);

  return (
    <div
      className={`
        relative w-full max-w-md
        bg-zinc-950 border-2 rounded-xl overflow-hidden
        ${rarity.color}
        shadow-2xl ${rarity.glow}
        ${className}
      `}
    >
      {/* Header with rarity badge */}
      <div className="relative h-32 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 border-b-2 border-current">
        {/* Rarity badge */}
        <div className="absolute top-3 right-3 px-3 py-1 rounded-full border-2 border-current bg-black/50 backdrop-blur">
          <div className="flex items-center gap-1.5">
            <Star size={14} className="fill-current" />
            <span className="text-xs font-bold tracking-wider">{rarity.label}</span>
          </div>
        </div>

        {/* Hazard indicator */}
        {asteroid.isPotentiallyHazardous && (
          <div className="absolute top-3 left-3 px-2 py-1 rounded bg-red-500/20 border border-red-500/50">
            <span className="text-xs font-bold text-red-400 uppercase tracking-wider">
              ⚠ Hazardous
            </span>
          </div>
        )}

        {/* Asteroid name */}
        <div className="absolute bottom-3 left-4 right-4">
          <h2 className="text-2xl font-bold text-zinc-100 leading-tight mb-1">
            {asteroid.name}
          </h2>
          <p className="text-sm font-mono text-zinc-400">{asteroid.designation}</p>
        </div>

        {/* Close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 left-3 p-2 rounded-full bg-black/50 hover:bg-black/70 text-zinc-400 hover:text-zinc-100 transition-colors"
            aria-label="Close"
          >
            ×
          </button>
        )}
      </div>

      {/* Stats grid */}
      <div className="p-4 space-y-3">
        {/* Size */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-zinc-900 border border-zinc-800">
            <Ruler size={18} className="text-cyan-400" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-zinc-500 mb-0.5">
              Estimated Size
            </div>
            <div className="text-lg font-bold text-zinc-100">
              {avgSize} {asteroid.size.unit}
            </div>
            {asteroid.comparisonSize && (
              <div className="text-xs text-zinc-400 mt-0.5">{asteroid.comparisonSize}</div>
            )}
          </div>
        </div>

        {/* Velocity */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-zinc-900 border border-zinc-800">
            <Gauge size={18} className="text-cyan-400" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-zinc-500 mb-0.5">
              Velocity
            </div>
            <div className="text-lg font-bold text-zinc-100">
              {asteroid.velocity.value.toLocaleString()} {asteroid.velocity.unit}
            </div>
          </div>
        </div>

        {/* Close Approach */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-zinc-900 border border-zinc-800">
            <Target size={18} className="text-cyan-400" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-zinc-500 mb-0.5">
              Miss Distance
            </div>
            <div className="text-lg font-bold text-zinc-100">
              {asteroid.missDistance.value.toLocaleString()} {asteroid.missDistance.unit}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">
              Closest: {new Date(asteroid.closeApproachDate).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Discovery Date */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-zinc-900 border border-zinc-800">
            <Calendar size={18} className="text-cyan-400" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-zinc-500 mb-0.5">
              Discovered
            </div>
            <div className="text-lg font-bold text-zinc-100">{asteroid.discoveryDate}</div>
          </div>
        </div>
      </div>

      {/* Fun fact section */}
      {asteroid.funFact && (
        <div className="mx-4 mb-4 p-3 rounded-lg bg-zinc-900/50 border border-zinc-800">
          <div className="text-xs uppercase tracking-wider text-cyan-400 mb-1.5 font-bold">
            Did You Know?
          </div>
          <p className="text-sm text-zinc-300 leading-relaxed">{asteroid.funFact}</p>
        </div>
      )}

      {/* Footer actions */}
      <div className="border-t-2 border-current bg-black/20 p-3">
        <button className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-500/50 text-cyan-400 font-semibold text-sm transition-all">
          <span>View Full Details</span>
          <ExternalLink size={14} />
        </button>
      </div>
    </div>
  );
}
