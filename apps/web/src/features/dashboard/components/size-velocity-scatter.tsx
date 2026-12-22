import { animated, useSpring } from "@react-spring/web";
import { ChartScatter, Diameter, Gauge } from "lucide-react";
import { useRef } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

import { trackEvent } from "@/lib/analytics";
import type { SizeVelocityDataPoint } from "@/lib/transformers/transformers";



// Recharts tooltip types
interface TooltipPayload {
  name: string;
  value: number;
  payload: SizeVelocityDataPoint;
}

interface SizeVelocityTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
}

// Animated number component
function AnimatedNumber({
  value,
  duration = 1000,
}: {
  value: number;
  duration?: number;
}) {
  const { number } = useSpring({
    from: { number: 0 },
    to: { number: value },
    config: { duration },
  });

  return (
    <animated.span>
      {number.to((n) => Math.floor(n).toLocaleString())}
    </animated.span>
  );
}

export const SizeVelocityTooltip = ({ active, payload }: SizeVelocityTooltipProps) => {
  if (active && payload && payload.length) {
    // Remove duplicates and group by unique asteroids
    const uniqueAsteroids = payload.reduce((acc, p) => {
      const key = p.payload.name;
      if (!acc.find((item) => item.payload.name === key)) {
        acc.push(p);
      }
      return acc;
    }, [] as TooltipPayload[]);

    // If multiple unique asteroids, show all of them
    if (uniqueAsteroids.length > 1) {
      return (
        <div className="bg-popover border border-border rounded-sm p-3 font-mono text-xs max-w-xs">
          <p className="font-mono text-muted-foreground text-[10px] mb-2 uppercase tracking-wider">
            Multiple Objects ({uniqueAsteroids.length})
          </p>
          <div className="space-y-3">
            {uniqueAsteroids.map((p, idx: number) => {
              const data = p.payload;
              const isHazardous = data.hazardous;
              return (
                <div
                  key={idx}
                  className="pb-3 border-b border-border last:border-b-0 last:pb-0"
                >
                  <p className="font-mono text-foreground font-bold mb-1 uppercase tracking-wider text-[10px]">
                    {data.name}
                  </p>
                  <div className="space-y-0.5 text-[10px]">
                    <p className="text-foreground">
                      <span className="text-subtle">Diameter:</span>{" "}
                      {data.diameter.toLocaleString()} m
                    </p>
                    <p className="text-foreground">
                      <span className="text-subtle">Velocity:</span>{" "}
                      {data.velocity.toLocaleString()} km/s
                    </p>
                    <p className="text-foreground">
                      <span className="text-subtle">Abs. Magnitude:</span>{" "}
                      {data.absoluteMagnitude.toFixed(1)} H
                    </p>
                  </div>
                  <div
                    className={`mt-1 pt-1 border-t border-border font-bold text-[10px] ${
                      isHazardous ? "text-pha" : "text-other-foreground"
                    }`}
                  >
                    {isHazardous ? "⚠ POTENTIALLY HAZARDOUS" : "✓ NON-HAZARDOUS"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Single asteroid
    const asteroidData = payload[0].payload;
    const isHazardous = asteroidData.hazardous;

    return (
      <div className="bg-popover border border-border rounded-sm p-3 font-mono text-xs">
        <p className="font-mono text-foreground font-bold mb-2 uppercase tracking-wider">
          {asteroidData.name}
        </p>
        <div className="space-y-1">
          <p className="text-foreground">
            <span className="text-subtle">Diameter:</span>{" "}
            {asteroidData.diameter.toLocaleString()} m
          </p>
          <p className="text-foreground">
            <span className="text-subtle">Velocity:</span>{" "}
            {asteroidData.velocity.toLocaleString()} km/s
          </p>
          <p className="text-foreground">
            <span className="text-subtle">Abs. Magnitude:</span>{" "}
            {asteroidData.absoluteMagnitude.toFixed(1)} H
          </p>
        </div>
        <div
          className={`mt-2 pt-2 border-t border-border font-bold ${
            isHazardous ? "text-pha" : "text-other-foreground"
          }`}
        >
          {isHazardous ? "⚠ POTENTIALLY HAZARDOUS" : "✓ NON-HAZARDOUS"}
        </div>
      </div>
    );
  }
  return null;
};

interface SizeVelocityScatterProps {
  data?: SizeVelocityDataPoint[];
}

export const SizeVelocityScatter = ({ data }: SizeVelocityScatterProps) => {
  const hasTrackedHover = useRef(false);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-subtle">
        No data available
      </div>
    );
  }

  // Filter out zero or near-zero diameter values (< 1m) for logarithmic scale
  // Log scale cannot handle zero or negative values
  const MIN_DIAMETER = 1;
  const validData = data.filter((item) => item.diameter >= MIN_DIAMETER);

  if (validData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-subtle">
        No data available (all diameters below minimum threshold)
      </div>
    );
  }

  // Split data by hazard status
  const safeAsteroids = validData.filter((item) => !item.hazardous);
  const hazardousAsteroids = validData.filter((item) => item.hazardous);

  // Calculate statistics using valid data only
  const largestAsteroid = validData.reduce(
    (max, item) => (item.diameter > max.diameter ? item : max),
    validData[0]
  );
  const fastestAsteroid = validData.reduce(
    (max, item) => (item.velocity > max.velocity ? item : max),
    validData[0]
  );

  // Track chart interactions
  const handleChartClick = () => {
    trackEvent('chart_interaction', {
      chart_type: 'size_velocity_scatter',
      interaction_type: 'click',
    });
  };

  const handleChartMouseMove = () => {
    // Track hover (debounced by only tracking once)
    if (!hasTrackedHover.current) {
      trackEvent('chart_interaction', {
        chart_type: 'size_velocity_scatter',
        interaction_type: 'hover',
      });
      hasTrackedHover.current = true;
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
        <ChartScatter className="h-5 w-5 text-bracket" />
        <h2 className="section-title">
          Size vs Velocity Distribution
        </h2>
      </div>

      {/* Statistics Grid - Only Unique Metrics */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Largest */}
        <div className="bg-background/50 p-3 sm:p-4 rounded-sm border border-border">
          <div className="flex items-center gap-1 mb-1">
            <Diameter className="h-3 w-3 text-bracket" />
            <div className="eyebrow">
              Largest Object
            </div>
          </div>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground font-mono break-words">
            <AnimatedNumber value={largestAsteroid.diameter} />
          </div>
          <div className="font-mono text-xs text-subtle mt-1">meters diameter</div>
          <div
            className="font-mono text-xs text-subtle mt-2 truncate"
            title={largestAsteroid.name}
          >
            {largestAsteroid.name}
          </div>
        </div>

        {/* Fastest */}
        <div className="bg-background/50 p-3 sm:p-4 rounded-sm border border-border">
          <div className="flex items-center gap-1 mb-1">
            <Gauge className="h-3 w-3 text-bracket" />
            <div className="eyebrow">
              Fastest Object
            </div>
          </div>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground font-mono break-words">
            <AnimatedNumber value={fastestAsteroid.velocity} />
          </div>
          <div className="font-mono text-xs text-subtle mt-1">km/s velocity</div>
          <div
            className="font-mono text-xs text-subtle mt-2 truncate"
            title={fastestAsteroid.name}
          >
            {fastestAsteroid.name}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-background/50 p-2 sm:p-4 rounded-sm border border-border">
        <ResponsiveContainer width="100%" height={480}>
          <ScatterChart
            margin={{ top: 20, right: 10, bottom: 60, left: 10 }}
            onClick={handleChartClick}
            onMouseMove={handleChartMouseMove}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              type="number"
              dataKey="diameter"
              name="Diameter"
              unit=" m"
              scale="log"
              domain={[1, 'auto']}
              allowDataOverflow={false}
              stroke="var(--border)"
              tick={{ fill: "var(--subtle)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              style={{ fontFamily: "var(--font-mono)" }}
              label={{
                value: "DIAMETER (METERS) - LOG SCALE",
                position: "bottom",
                offset: 40,
                style: {
                  fill: "var(--subtle)",
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  fontWeight: "bold",
                },
              }}
            />
            <YAxis
              type="number"
              dataKey="velocity"
              name="Velocity"
              unit=" km/s"
              stroke="var(--border)"
              tick={{ fill: "var(--subtle)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              style={{ fontFamily: "var(--font-mono)" }}
              label={{
                value: "VELOCITY (KM/S)",
                angle: -90,
                position: "insideLeft",
                style: {
                  fill: "var(--subtle)",
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  fontWeight: "bold",
                },
              }}
            />
            <ZAxis range={[60, 500]} />
            <Tooltip
              content={<SizeVelocityTooltip />}
              cursor={{ strokeDasharray: "3 3", stroke: "var(--border)" }}
            />
            <Scatter
              name="Non-Hazardous"
              data={safeAsteroids}
              fill="var(--other)"
              fillOpacity={0.7}
              stroke="var(--other)"
              strokeWidth={1}
            />
            <Scatter
              name="Potentially Hazardous"
              data={hazardousAsteroids}
              fill="var(--pha)"
              fillOpacity={0.8}
              stroke="var(--pha)"
              strokeWidth={1}
            />
          </ScatterChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-other rounded-full border border-other"></div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
              Non-Hazardous
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-pha rounded-full border border-pha"></div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
              Potentially Hazardous
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
