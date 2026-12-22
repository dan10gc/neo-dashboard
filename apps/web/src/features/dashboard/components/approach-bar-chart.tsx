import { animated, useSpring } from "@react-spring/web";
import { ChartBarStacked } from "lucide-react";
import { useRef } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { trackEvent } from "@/lib/analytics";
import { formatUtcDate } from "@/lib/dates";

// Animated decimal number component (for averages)
function AnimatedDecimal({
  value,
  decimals = 1,
  duration = 1000,
}: {
  value: number;
  decimals?: number;
  duration?: number;
}) {
  const { number } = useSpring({
    from: { number: 0 },
    to: { number: value },
    config: { duration },
  });

  return <animated.span>{number.to((n) => n.toFixed(decimals))}</animated.span>;
}

interface ChartData {
  date: string;
  hazardous: number;
  safe: number;
  total: number;
}

interface ApproachBarChartProps {
  data?: ChartData[];
}

export const ApproachBarChart = ({ data }: ApproachBarChartProps) => {
  const hasTrackedHover = useRef(false);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-subtle">
        No data available
      </div>
    );
  }

  // Calculate statistics
  const avgPerDay =
    data.reduce((sum, item) => sum + item.total, 0) / data.length;
  const peakDay = data.reduce(
    (max, item) => (item.total > max.total ? item : max),
    data[0]
  );

  const formattedData = data.map((item) => ({
    ...item,
    dateFormatted: formatUtcDate(item.date),
  }));

  // Track chart interactions
  const handleChartClick = () => {
    trackEvent('chart_interaction', {
      chart_type: 'approaches_bar',
      interaction_type: 'click',
    });
  };

  const handleChartMouseMove = () => {
    // Track hover (debounced by only tracking once)
    if (!hasTrackedHover.current) {
      trackEvent('chart_interaction', {
        chart_type: 'approaches_bar',
        interaction_type: 'hover',
      });
      hasTrackedHover.current = true;
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
        <ChartBarStacked className="h-5 w-5 text-bracket" />
        <h2 className="section-title">
          Close Approaches Over Time
        </h2>
      </div>

      <div className="mb-6">
        <div className="bg-background/50 p-4 rounded-sm border border-border inline-block">
          <div className="eyebrow mb-1">
            Average Approaches Per Day
          </div>
          <div className="text-3xl font-bold text-foreground font-mono">
            <AnimatedDecimal value={avgPerDay} decimals={1} />
          </div>
          <div className="font-mono text-xs text-subtle mt-1">
            across {data.length} day{data.length !== 1 ? "s" : ""}
          </div>
        </div>
      </div>

      {/* Peak Activity Notice */}
      <div className="bg-background/50 border border-border p-3 rounded-sm mb-6">
        <div className="flex items-start gap-2">
          <div className="text-foreground text-xs font-mono">
            <span className="font-bold uppercase tracking-wider">
              Peak Activity:
            </span>{" "}
            {formatUtcDate(peakDay.date)} with {peakDay.total} approaches
            {peakDay.hazardous > 0 && (
              <span className="text-pha">
                {" "}
                ({peakDay.hazardous} potentially hazardous)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-background/50 p-4 rounded-sm border border-border">
        <ResponsiveContainer width="100%" height={400}>
          <BarChart
            data={formattedData}
            barGap={0}
            onClick={handleChartClick}
            onMouseMove={handleChartMouseMove}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="dateFormatted"
              stroke="var(--border)"
              tick={{ fill: "var(--subtle)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              style={{ fontFamily: "var(--font-mono)" }}
            />
            <YAxis
              stroke="var(--border)"
              tick={{ fill: "var(--subtle)", fontSize: 11 }}
              tickLine={{ stroke: "var(--border)" }}
              style={{ fontFamily: "var(--font-mono)" }}
              label={{
                value: "Approaches",
                angle: -90,
                position: "insideLeft",
                style: {
                  fill: "var(--subtle)",
                  fontSize: 11,
                  fontFamily: "var(--font-mono)",
                },
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: "2px",
                fontFamily: "var(--font-mono)",
                fontSize: "11px",
              }}
              labelStyle={{
                color: "var(--foreground)",
                fontWeight: "bold",
                textTransform: "uppercase",
                marginBottom: "4px",
              }}
              itemStyle={{ color: "var(--foreground)", padding: "2px 0" }}
              cursor={{ fill: "var(--accent)" }}
            />
            <Bar
              dataKey="safe"
              fill="var(--other)"
              name="Non-Hazardous"
              radius={[0, 0, 0, 0]}
              stackId="a"
            />
            <Bar
              dataKey="hazardous"
              fill="var(--pha)"
              name="Potentially Hazardous"
              radius={[2, 2, 0, 0]}
              stackId="a"
            />
          </BarChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-other rounded-sm"></div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
              Non-Hazardous
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-pha rounded-sm"></div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
              Potentially Hazardous
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
