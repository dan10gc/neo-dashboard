import { useId, useRef } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { trackEvent } from "@/lib/analytics";
import { DATE_WITH_WEEKDAY, formatUtcDate } from "@/lib/dates";
import type { AsteroidCountByDate } from "@/lib/transformers/transformers";

import { ChartContainer } from "./chart-container";

const AXIS_STYLE = { fontFamily: "var(--font-mono)" };
const AXIS_TICK = { fill: "var(--subtle)", fontSize: 11 };

interface ApproachBarChartProps {
  /** One entry per UTC day of the tracking window, in date order */
  data: AsteroidCountByDate[];
}

export const ApproachBarChart = ({ data }: ApproachBarChartProps) => {
  const headingId = useId();
  const hasTrackedHover = useRef(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  const hasData = data.length > 0;
  const average = hasData
    ? data.reduce((sum, { total }) => sum + total, 0) / data.length
    : 0;

  const handleChartClick = () => {
    trackEvent("chart_interaction", {
      chart_type: "approaches_bar",
      interaction_type: "click",
    });
  };

  const handleChartMouseMove = () => {
    // Only the first hover is tracked
    if (hasTrackedHover.current) return;
    trackEvent("chart_interaction", {
      chart_type: "approaches_bar",
      interaction_type: "hover",
    });
    hasTrackedHover.current = true;
  };

  return (
    <Card role="region" aria-labelledby={headingId} className="gap-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="section-title">
          Approaches per day
        </h3>
        {hasData && <Summary data={data} average={average} />}
      </div>

      {hasData ? (
        <>
          <ChartContainer height={280}>
            <BarChart
              data={data}
              margin={{ top: 5, right: 0, bottom: 0, left: 0 }}
              onClick={handleChartClick}
              onMouseMove={handleChartMouseMove}
            >
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                // Mobile only has room for the day of the month
                tickFormatter={(date: string) =>
                  formatUtcDate(date, isDesktop ? undefined : { day: "numeric" })
                }
                interval={0}
                stroke="var(--border)"
                tick={AXIS_TICK}
                tickLine={false}
                style={AXIS_STYLE}
              />
              <YAxis
                allowDecimals={false}
                width={28}
                axisLine={false}
                tick={AXIS_TICK}
                tickLine={false}
                style={AXIS_STYLE}
              />
              <Tooltip
                labelFormatter={(date) =>
                  formatUtcDate(String(date), DATE_WITH_WEEKDAY)
                }
                separator=": "
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "2px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                }}
                labelStyle={{ color: "var(--foreground)", fontWeight: "bold" }}
                itemStyle={{ color: "var(--foreground)", padding: "2px 0" }}
                cursor={{ fill: "var(--accent)" }}
              />
              <Bar
                dataKey="others"
                name="Other"
                stackId="objects"
                fill="var(--other)"
                maxBarSize={36}
                isAnimationActive={false}
              />
              <Bar
                dataKey="phas"
                name="Potentially hazardous"
                stackId="objects"
                fill="var(--pha)"
                maxBarSize={36}
                isAnimationActive={false}
              />
              <ReferenceLine
                y={average}
                stroke="var(--foreground)"
                strokeDasharray="4 4"
              />
            </BarChart>
          </ChartContainer>
          <Legend />
        </>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No objects pass near Earth this week
        </p>
      )}
    </Card>
  );
};

function Summary({
  data,
  average,
}: {
  data: AsteroidCountByDate[];
  average: number;
}) {
  // The earliest day wins a tie
  const peak = data.reduce((max, day) => (day.total > max.total ? day : max));

  return (
    <p className="text-xs text-subtle lg:text-sm">
      avg <SummaryValue>{average.toFixed(1)}</SummaryValue> / day · peak{" "}
      <SummaryValue>{formatUtcDate(peak.date)}</SummaryValue> (
      <SummaryValue>{String(peak.total)}</SummaryValue>)
    </p>
  );
}

const SummaryValue = ({ children }: { children: string }) => (
  <span className="font-mono text-foreground">{children}</span>
);

const Legend = () => (
  <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground lg:text-sm">
    <li className="flex items-center gap-2">
      <span className="size-3 rounded-xs bg-pha" />
      Potentially hazardous
    </li>
    <li className="flex items-center gap-2">
      <span className="size-3 rounded-xs bg-other" />
      Other
    </li>
    <li className="flex items-center gap-2">
      <span className="w-4 border-t border-dashed border-foreground" />
      Daily average
    </li>
  </ul>
);
