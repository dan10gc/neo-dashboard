import { AlertCircle, Info, Orbit } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import type { OrbitalData } from '../types/orbital-data';

interface OrbitalDataSectionProps {
  data: OrbitalData;
  isLoading?: boolean;
  error?: Error | null;
}

export const OrbitalDataSection = ({
  data,
  isLoading,
  error: errorProp,
}: OrbitalDataSectionProps) => {
  if (errorProp) {
    return (
      <Card className="bg-zinc-900/50 border-zinc-800 p-6">
        <div className="flex items-center gap-3 text-red-400">
          <AlertCircle className="h-5 w-5" />
          <div>
            <div className="font-bold text-sm">Failed to load orbital data</div>
            <div className="text-xs text-zinc-500 mt-1">{errorProp.message}</div>
          </div>
        </div>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="bg-zinc-900/50 border-zinc-800 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-zinc-800 rounded w-1/2" />
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-3/4" />
                <div className="h-8 bg-zinc-800 rounded" />
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="bg-zinc-900/50 border-zinc-800 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-zinc-700">
        <div className="flex items-center gap-2">
          <Orbit className="h-5 w-5 text-cyan-400" />
          <h2 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
            Orbital Parameters
          </h2>
        </div>
        {data.orbitClass && (
          <Badge
            variant="outline"
            className="bg-purple-500/10 text-purple-400 border-purple-500/30 font-mono text-xs"
          >
            {data.orbitClass.name}
          </Badge>
        )}
      </div>

      {/* Orbit Classification Description */}
      {data.orbitClass?.description && (
        <div className="mb-6 p-3 bg-purple-500/5 border border-purple-500/20 rounded">
          <div className="text-xs text-purple-300 leading-relaxed">
            {data.orbitClass.description}
          </div>
        </div>
      )}

      {/* Orbital Elements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Eccentricity */}
        <OrbitalParameter
          label="Eccentricity"
          symbol="e"
          value={data.eccentricity.value}
          units={data.eccentricity.units}
          tooltip="How elliptical the orbit is. 0 = perfect circle, closer to 1 = very elongated"
        />

        {/* Semi-major Axis */}
        <OrbitalParameter
          label="Semi-major Axis"
          symbol="a"
          value={data.semiMajorAxis.value}
          units={data.semiMajorAxis.units}
          tooltip="Average distance from the Sun"
        />

        {/* Inclination */}
        <OrbitalParameter
          label="Inclination"
          symbol="i"
          value={data.inclination.value}
          units={data.inclination.units}
          tooltip="Tilt of the orbit relative to Earth's orbital plane"
        />

        {/* Orbital Period */}
        <OrbitalParameter
          label="Orbital Period"
          symbol="P"
          value={formatPeriod(data.orbitalPeriod.value, data.orbitalPeriod.units)}
          units=""
          tooltip="Time to complete one orbit around the Sun"
        />

        {/* Perihelion Distance */}
        <OrbitalParameter
          label="Perihelion"
          symbol="q"
          value={data.perihelionDistance.value}
          units={data.perihelionDistance.units}
          tooltip="Closest distance to the Sun"
          highlight="cyan"
        />

        {/* Aphelion Distance */}
        <OrbitalParameter
          label="Aphelion"
          symbol="Q"
          value={data.aphelionDistance.value}
          units={data.aphelionDistance.units}
          tooltip="Farthest distance from the Sun"
          highlight="orange"
        />
      </div>

      {/* Advanced Parameters (Optional) */}
      {(data.longitudeOfAscendingNode ||
        data.argumentOfPerihelion ||
        data.meanAnomaly) && (
        <details className="mt-6 pt-4 border-t border-zinc-800">
          <summary className="cursor-pointer text-xs text-zinc-500 uppercase tracking-wider hover:text-zinc-400 transition-colors">
            Advanced Orbital Elements
          </summary>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {data.longitudeOfAscendingNode && (
              <OrbitalParameter
                label="Long. of Asc. Node"
                symbol="Ω"
                value={data.longitudeOfAscendingNode.value}
                units={data.longitudeOfAscendingNode.units}
                tooltip="Where the orbit crosses Earth's orbital plane going northward"
                size="small"
              />
            )}
            {data.argumentOfPerihelion && (
              <OrbitalParameter
                label="Arg. of Perihelion"
                symbol="ω"
                value={data.argumentOfPerihelion.value}
                units={data.argumentOfPerihelion.units}
                tooltip="Angle to perihelion from ascending node"
                size="small"
              />
            )}
            {data.meanAnomaly && (
              <OrbitalParameter
                label="Mean Anomaly"
                symbol="M"
                value={data.meanAnomaly.value}
                units={data.meanAnomaly.units}
                tooltip="Position in orbit at epoch time"
                size="small"
              />
            )}
            {data.meanMotion && (
              <OrbitalParameter
                label="Mean Motion"
                symbol="n"
                value={data.meanMotion.value}
                units={data.meanMotion.units}
                tooltip="Average angular speed in orbit"
                size="small"
              />
            )}
          </div>
        </details>
      )}

      {/* Data Source Footer */}
      <div className="mt-6 pt-4 border-t border-zinc-800">
        <div className="text-xs text-zinc-600 leading-relaxed">
          Data from NASA JPL Small-Body Database. Orbital elements are subject
          to uncertainty and regular updates.
        </div>
      </div>
    </Card>
  );
};

interface OrbitalParameterProps {
  label: string;
  symbol: string;
  value: string;
  units?: string;
  tooltip?: string;
  highlight?: 'cyan' | 'orange';
  size?: 'normal' | 'small';
}

const OrbitalParameter = ({
  label,
  symbol,
  value,
  units,
  tooltip,
  highlight,
  size = 'normal',
}: OrbitalParameterProps) => {
  const highlightColors = {
    cyan: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/5',
    orange: 'text-orange-400 border-orange-500/20 bg-orange-500/5',
  };

  const paramCard = (
    <div
      className={`p-3 rounded border transition-colors ${
        highlight
          ? highlightColors[highlight]
          : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xs text-zinc-500 uppercase tracking-wide">
          {label}
        </span>
        <span className="text-xs text-zinc-600 font-mono">({symbol})</span>
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3 w-3 text-zinc-600 hover:text-zinc-400" />
              </TooltipTrigger>
              <TooltipContent className="bg-zinc-900 border-2 border-zinc-700 text-zinc-100 font-mono text-xs max-w-xs">
                {tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <span
          className={`font-bold font-mono ${
            size === 'small' ? 'text-lg' : 'text-2xl'
          } ${highlight ? '' : 'text-zinc-100'}`}
        >
          {value}
        </span>
        {units && (
          <span className="text-xs text-zinc-600 uppercase">{units}</span>
        )}
      </div>
    </div>
  );

  return paramCard;
};

/**
 * Format orbital period to human-readable format
 */
function formatPeriod(value: string, units?: string): string {
  if (value === 'N/A') return 'N/A';

  const days = parseFloat(value);
  if (isNaN(days)) return value;

  // Convert days to years if over 365 days
  if (days >= 365) {
    const years = (days / 365.25).toFixed(2);
    return `${years} years`;
  }

  return `${days.toFixed(1)} days`;
}
