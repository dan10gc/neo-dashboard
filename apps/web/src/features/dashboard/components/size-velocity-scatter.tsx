import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react";
import {
  CartesianGrid,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  usePlotArea,
} from "recharts";

import { Card } from "@/components/ui/card";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useUnitSystem } from "@/hooks/useUnitSystem";
import type { CloseApproach } from "@/lib/transformers/transformers";
import {
  KM_PER_MILE,
  METERS_PER_FOOT,
  METERS_PER_MILE,
  SPEED_UNITS,
  type UnitSystem,
  convertSpeed,
  formatSize,
  formatSpeed,
} from "@/lib/units";

import { AXIS_STYLE, AXIS_TICK } from "./chart-axis";
import { ChartContainer } from "./chart-container";

const HEIGHT = 280;
const MARGIN = { top: 5, right: 20, bottom: 0, left: 0 };
const Y_AXIS_WIDTH = 28;
const X_AXIS_HEIGHT = 30;

interface SizeStep {
  meters: number;
  label: string;
  /** Left out where its label would touch the one beside it */
  needsRoom?: boolean;
}

/** Round numbers in each system. Points are always placed in m and km/s. */
const SIZE_STEPS: Record<UnitSystem, SizeStep[]> = {
  metric: [
    { meters: 10, label: "10 m" },
    { meters: 100, label: "100 m" },
    { meters: 1_000, label: "1 km" },
    { meters: 10_000, label: "10 km" },
    { meters: 100_000, label: "100 km" },
  ],
  imperial: [
    { meters: 100 * METERS_PER_FOOT, label: "100 ft" },
    { meters: 1_000 * METERS_PER_FOOT, label: "1,000 ft", needsRoom: true },
    { meters: METERS_PER_MILE, label: "1 mi" },
    { meters: 10 * METERS_PER_MILE, label: "10 mi" },
    { meters: 50 * METERS_PER_MILE, label: "50 mi", needsRoom: true },
  ],
};

/** In km/s. `max` is the usual end of the axis. */
const SPEED_AXIS: Record<UnitSystem, { step: number; max: number }> = {
  metric: { step: 10, max: 30 },
  imperial: { step: 5 * KM_PER_MILE, max: 20 * KM_PER_MILE },
};

/** The usual ends of the size axis, with room for 10 m and 100 km */
const MIN_SIZE = 7;
const MAX_SIZE = 130_000;
/** Below this, a mobile axis is too long to fit every step's label */
const MIN_SIZE_WITH_ALL_STEPS = 3;
/** Room beyond the outermost points */
const SIZE_PADDING = 1.3;
const SPEED_PADDING = 1.05;

/** How close the mouse or a tap has to be to a point, in pixels */
const PICK_RADIUS = 24;
const TOOLTIP_WIDTH = 192;
/** Between a point and its tooltip */
const TOOLTIP_GAP = 14;

interface SizeVelocityScatterProps {
  /** Every pass in the tracking window */
  approaches: CloseApproach[];
}

export const SizeVelocityScatter = ({
  approaches,
}: SizeVelocityScatterProps) => {
  const headingId = useId();
  const { unitSystem } = useUnitSystem();

  // The log scale has no place for a size of 0
  const plotted = approaches.filter(({ diameter }) => diameter > 0);

  return (
    <Card role="region" aria-labelledby={headingId} className="gap-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="section-title">
          Size vs. speed
        </h3>
        {plotted.length > 0 && (
          <p className="text-xs text-subtle lg:text-sm">
            diameter on a log scale
          </p>
        )}
      </div>

      {plotted.length > 0 ? (
        <>
          <ChartContainer height={HEIGHT}>
            <Plot approaches={plotted} unitSystem={unitSystem} />
          </ChartContainer>
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground lg:text-sm">
            <p>Speed, {SPEED_UNITS[unitSystem]} ↑ · Diameter →</p>
            <Legend />
          </div>
        </>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No objects pass near Earth this week
        </p>
      )}
    </Card>
  );
};

interface Domains {
  size: [min: number, max: number];
  speed: [min: number, max: number];
}

/** Leaves room around the outermost points, so none are cut off */
const getDomains = (
  approaches: CloseApproach[],
  unitSystem: UnitSystem
): Domains => {
  const { step, max } = SPEED_AXIS[unitSystem];
  const sizes = approaches.map(({ diameter }) => diameter);
  const topSpeed = Math.max(...approaches.map((a) => a.kmPerSecond));

  return {
    size: [
      Math.min(MIN_SIZE, Math.min(...sizes) / SIZE_PADDING),
      Math.max(MAX_SIZE, Math.max(...sizes) * SIZE_PADDING),
    ],
    speed: [
      0,
      Math.max(
        max,
        Math.ceil((topSpeed * SPEED_PADDING) / step) * step
      ),
    ],
  };
};

/** Where a chart of this width draws a point, in pixels from its top left */
const getPosition = (
  { diameter, kmPerSecond }: CloseApproach,
  { size, speed }: Domains,
  chartWidth: number
) => {
  const plotWidth = chartWidth - Y_AXIS_WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - X_AXIS_HEIGHT - MARGIN.top - MARGIN.bottom;
  const across = Math.log(diameter / size[0]) / Math.log(size[1] / size[0]);
  const up = kmPerSecond / speed[1];

  return {
    x: MARGIN.left + Y_AXIS_WIDTH + across * plotWidth,
    y: MARGIN.top + (1 - up) * plotHeight,
  };
};

/** An object can pass more than once in a week */
const passKey = ({ id, time }: CloseApproach) => `${id}-${time}`;

interface PlotProps extends SizeVelocityScatterProps {
  unitSystem: UnitSystem;
}

/**
 * Recharts only reacts to the point under the mouse, which is too small to tap,
 * so this picks the nearest one itself, and handles the arrow keys.
 */
function Plot({ approaches, unitSystem }: PlotProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const ref = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{
    key: string;
    chartWidth: number;
  } | null>(null);

  const domains = getDomains(approaches, unitSystem);
  // A tiny object makes the axis longer, which is a tight fit on mobile
  const hasRoom = isDesktop || domains.size[0] > MIN_SIZE_WITH_ALL_STEPS;
  const sizeSteps = SIZE_STEPS[unitSystem].filter(
    ({ needsRoom }) => hasRoom || !needsRoom
  );
  const speedStep = SPEED_AXIS[unitSystem].step;
  const speedSteps = Array.from(
    { length: Math.round(domains.speed[1] / speedStep) + 1 },
    (_, step) => step * speedStep
  );
  const selected =
    selection && approaches.find((a) => passKey(a) === selection.key);

  const selectNearest = (event: MouseEvent<HTMLDivElement>) => {
    const { left, top, width } = event.currentTarget.getBoundingClientRect();
    const distances = approaches.map((approach) => {
      const { x, y } = getPosition(approach, domains, width);
      return Math.hypot(event.clientX - left - x, event.clientY - top - y);
    });
    const nearest = Math.min(...distances);
    const key = passKey(approaches[distances.indexOf(nearest)]);

    setSelection((current) => {
      if (nearest > PICK_RADIUS) return null;
      return current?.key === key ? current : { key, chartWidth: width };
    });
  };

  const selectByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") setSelection(null);
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();

    const bySize = [...approaches].sort((a, b) => a.diameter - b.diameter);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const start = step === 1 ? -1 : bySize.length;
    const from = selected ? bySize.indexOf(selected) : start;
    const next = bySize.at((from + step) % bySize.length)!;
    setSelection({
      key: passKey(next),
      chartWidth: event.currentTarget.getBoundingClientRect().width,
    });
  };

  // A touch screen has no mouse to leave the chart, so a tap elsewhere closes it
  const isOpen = selection !== null;
  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = ({ target }: PointerEvent) => {
      if (!ref.current?.contains(target as Node)) setSelection(null);
    };
    document.addEventListener("pointerup", closeOutside);
    return () => document.removeEventListener("pointerup", closeOutside);
  }, [isOpen]);

  return (
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions -- role="application" handles its own keys
    <div
      ref={ref}
      // Recharts puts the chart in a box without a width
      className="relative w-max rounded-xs focus-visible:outline-2 focus-visible:outline-ring"
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- The arrow keys only work when it has the focus
      tabIndex={0}
      role="application"
      aria-label="Objects by size and speed. Use the left and right arrow keys to go through them."
      onKeyDown={selectByKey}
      onBlur={() => setSelection(null)}
      onMouseMove={selectNearest}
      onClick={selectNearest}
      onMouseLeave={() => setSelection(null)}
    >
      <ScatterChart margin={MARGIN} accessibilityLayer={false}>
        <CartesianGrid stroke="var(--border)" />
        <XAxis
          type="number"
          dataKey="diameter"
          scale="log"
          domain={domains.size}
          ticks={sizeSteps.map(({ meters }) => meters)}
          tickFormatter={(meters: number) =>
            sizeSteps.find((step) => step.meters === meters)?.label ?? ""
          }
          interval={0}
          height={X_AXIS_HEIGHT}
          stroke="var(--border)"
          tick={AXIS_TICK}
          tickLine={false}
          style={AXIS_STYLE}
        />
        <YAxis
          type="number"
          dataKey="kmPerSecond"
          domain={domains.speed}
          ticks={speedSteps}
          tickFormatter={(kmPerSecond: number) =>
            convertSpeed(kmPerSecond, unitSystem).toFixed(0)
          }
          width={Y_AXIS_WIDTH}
          axisLine={false}
          tick={AXIS_TICK}
          tickLine={false}
          style={AXIS_STYLE}
        />
        <Scatter
          data={approaches.filter(({ isPha }) => !isPha)}
          shape={OtherPoint}
          isAnimationActive={false}
        />
        {/* Last, so PHAs are drawn on top */}
        <Scatter
          data={approaches.filter(({ isPha }) => isPha)}
          shape={(props: PointProps) =>
            isDesktop ? <LabelledPhaPoint {...props} /> : <PhaPoint {...props} />
          }
          isAnimationActive={false}
        />
      </ScatterChart>
      {/* Always there, so screen readers announce what appears in it */}
      <div aria-live="polite">
        {selected && (
          <Details
            approach={selected}
            unitSystem={unitSystem}
            position={getPosition(selected, domains, selection.chartWidth)}
            chartWidth={selection.chartWidth}
          />
        )}
      </div>
    </div>
  );
}

interface DetailsProps {
  approach: CloseApproach;
  unitSystem: UnitSystem;
  position: { x: number; y: number };
  chartWidth: number;
}

/** A ring around the point, and a tooltip above or below it */
function Details({
  approach,
  unitSystem,
  position: { x, y },
  chartWidth,
}: DetailsProps) {
  const isInTopHalf = y < HEIGHT / 2;

  return (
    <div className="pointer-events-none">
      <div
        data-testid="selected-point"
        className="absolute size-5 -translate-1/2 rounded-full border-2 border-foreground"
        style={{ left: x, top: y }}
      />
      <div
        role="tooltip"
        className="absolute z-10 rounded-xs border border-border bg-popover p-2.5 font-mono text-[11px] leading-5 text-foreground"
        style={{
          width: TOOLTIP_WIDTH,
          left: Math.min(
            Math.max(x - TOOLTIP_WIDTH / 2, 0),
            chartWidth - TOOLTIP_WIDTH
          ),
          ...(isInTopHalf
            ? { top: y + TOOLTIP_GAP }
            : { bottom: HEIGHT - y + TOOLTIP_GAP }),
        }}
      >
        <p className="font-bold">{approach.name}</p>
        <p>Diameter: {formatSize(approach.diameter, unitSystem)}</p>
        <p>Speed: {formatSpeed(approach.kmPerSecond, unitSystem)}</p>
        {approach.isPha ? (
          <p className="text-pha">◆ Potentially hazardous</p>
        ) : (
          <p className="text-other-foreground">● Other</p>
        )}
      </div>
    </div>
  );
}

interface PointProps {
  cx?: number;
  cy?: number;
  payload?: CloseApproach;
}

const OtherPoint = ({ cx = 0, cy = 0 }: PointProps) => (
  <circle
    cx={cx}
    cy={cy}
    r={5}
    fill="var(--other)"
    // Separates points that overlap
    stroke="var(--card)"
  />
);

const PhaPoint = ({ cx = 0, cy = 0 }: PointProps) => (
  <path
    d={`M${cx},${cy - 7}l7,7l-7,7l-7,-7z`}
    fill="var(--pha)"
    stroke="var(--card)"
  />
);

/** Names the PHA that the alert card names */
const LabelledPhaPoint = ({ cx = 0, cy = 0, payload }: PointProps) => {
  const plot = usePlotArea();
  // The label goes on the side with more room
  const isLabelOnLeft = plot !== undefined && cx > plot.x + plot.width / 2;

  return (
    <>
      <PhaPoint cx={cx} cy={cy} />
      {payload?.isClosestPha && (
        <text
          x={isLabelOnLeft ? cx - 12 : cx + 12}
          y={cy}
          textAnchor={isLabelOnLeft ? "end" : "start"}
          dominantBaseline="central"
          fill="var(--pha)"
          fontSize={12}
          style={AXIS_STYLE}
          // Keeps the name readable over other points
          stroke="var(--card)"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {payload.name}
        </text>
      )}
    </>
  );
};

const Legend = () => (
  <ul className="flex flex-wrap gap-x-6 gap-y-2">
    <li className="flex items-center gap-2">
      <span className="size-2.5 rotate-45 bg-pha" />
      Potentially hazardous
    </li>
    <li className="flex items-center gap-2">
      <span className="size-2.5 rounded-full bg-other" />
      Other
    </li>
  </ul>
);
