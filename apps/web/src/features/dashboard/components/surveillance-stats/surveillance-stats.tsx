import { animated, useSpring } from "@react-spring/web";
import { AlertTriangle, Circle, Orbit, Target } from "lucide-react";

import { Card } from "@/components/ui/card";
import { useUnitPreferences } from "@/hooks/useUnitPreferences";
import { formatDiameter, formatDistance, getDistanceUnitLabel } from "@/lib/units";

import { UnitToggle } from "./unit-toggle";

interface SurveillanceStatsProps {
  totalAsteroids: number;
  totalHazardous: number;
  largestAsteroidKm: number;
  closestApproachAu: number;
}

// Animated number component
function AnimatedNumber({ value, duration = 1000 }: { value: number; duration?: number }) {
  const { number } = useSpring({
    from: { number: 0 },
    to: { number: value },
    config: { duration },
  });

  return <animated.span>{number.to((n) => Math.floor(n).toLocaleString())}</animated.span>;
}

// Animated decimal number component (for percentages and decimals)
function AnimatedDecimal({ value, decimals = 1, duration = 1000 }: { value: number; decimals?: number; duration?: number }) {
  const { number } = useSpring({
    from: { number: 0 },
    to: { number: value },
    config: { duration },
  });

  return <animated.span>{number.to((n) => n.toFixed(decimals))}</animated.span>;
}

export function SurveillanceStats({
  totalAsteroids,
  totalHazardous,
  largestAsteroidKm,
  closestApproachAu,
}: SurveillanceStatsProps) {
  const {
    diameterUnit,
    distanceUnit,
    toggleDiameterUnit,
    toggleDistanceUnit
  } = useUnitPreferences();

  return (
    <Card className="p-6 h-full">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="mb-6 pb-4 border-b border-border">
          <h3 className="section-title text-center">
            Quick Surveillance Stats
          </h3>
        </div>

        {/* Stats Grid */}
        <div className="flex-1 space-y-6">
          {/* Objects Tracked */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Orbit className="h-4 w-4 text-bracket" />
              <div className="eyebrow">
                Objects Tracked
              </div>
            </div>
            <div className="text-4xl font-bold text-foreground font-mono">
              <AnimatedNumber value={totalAsteroids} />
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border"></div>

          {/* Potentially Hazardous */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-pha" />
              <div className="eyebrow">
                Potentially Hazardous
              </div>
            </div>
            <div className="text-4xl font-bold text-pha font-mono">
              <AnimatedNumber value={totalHazardous} />
            </div>
            <div className="mt-2 font-mono text-xs text-subtle">
              (<AnimatedDecimal value={(totalHazardous / totalAsteroids) * 100} />% of total)
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border"></div>

          {/* Largest Object */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Circle className="h-4 w-4 text-bracket" />
              <div className="eyebrow">
                Largest Object
              </div>
              <UnitToggle
                currentUnit={diameterUnit}
                onToggle={toggleDiameterUnit}
                ariaLabel={`Toggle diameter unit from ${diameterUnit}`}
              />
            </div>
            <div className="text-3xl font-bold text-foreground font-mono">
              {formatDiameter(largestAsteroidKm, diameterUnit)}
            </div>
            <div className="mt-1 font-mono text-xs text-subtle">
              max diameter
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border"></div>

          {/* Closest Approach */}
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Target className="h-4 w-4 text-bracket" />
              <div className="eyebrow">
                Closest Approach
              </div>
              <UnitToggle
                currentUnit={distanceUnit}
                onToggle={toggleDistanceUnit}
                ariaLabel={`Toggle distance unit from ${distanceUnit}`}
              />
            </div>
            <div className="text-3xl font-bold text-foreground font-mono">
              {formatDistance(closestApproachAu, distanceUnit)}
            </div>
            <div className="mt-1 font-mono text-xs text-subtle">
              {getDistanceUnitLabel(distanceUnit)}
            </div>
          </div>
        </div>

        {/* System Status Footer */}
        <div className="mt-6 pt-4 border-t border-border">
          <div className="bg-background/50 px-4 py-3 rounded-sm border border-border text-center">
            <div className="flex items-center justify-center gap-2 text-foreground font-mono text-sm font-bold">
              <span className="animate-pulse">●</span>
              <span>ALL SYSTEMS NOMINAL</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
