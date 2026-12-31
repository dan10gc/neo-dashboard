import type { ReactNode } from "react";
import { Link } from "react-router";

import { Card } from "@/components/ui/card";
import { useUnitSystem } from "@/hooks/useUnitSystem";
import { trackEvent } from "@/lib/analytics";
import { DATE_WITH_WEEKDAY, describePeriod, formatUtcDate } from "@/lib/dates";
import { levelStyle } from "@/lib/level-style";
import {
  ALERT_LEVELS,
  type CloseApproachAssessment,
  type ClosePass,
} from "@/lib/transformers";
import {
  SPEED_UNITS,
  type UnitSystem,
  convertSpeed,
  formatSize,
  formatSizeRange,
} from "@/lib/units";
import { cn } from "@/lib/utils";

const MAX_SCORE = ALERT_LEVELS.length;

interface AlertCardProps {
  assessment: CloseApproachAssessment;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
}

/** Explains the week at a glance: the alert level, why it was chosen and four stats. */
export function AlertCard({ assessment, earlierDates }: AlertCardProps) {
  const { level, closestObject, fastestKmPerSecond } = assessment;
  const { unitSystem } = useUnitSystem();

  const trackLearnMore = () =>
    trackEvent("close_approach_learn_more_clicked", {
      alert_level: level.name,
      alert_score: level.score,
      total_hazardous: assessment.totalPhas,
      source: "close_approach_assessment_card",
    });

  return (
    <Card
      role="region"
      aria-label="Close approach alert"
      style={levelStyle(level.score)}
      className="@container border-(--level)/35 bg-[color-mix(in_srgb,var(--level)_9%,var(--card))] p-6"
    >
      <div className="flex items-center gap-5 @xl:gap-7">
        <div
          aria-hidden
          className="font-mono text-8xl leading-none font-bold text-(--level) @xl:text-9xl"
        >
          {level.score}
        </div>
        <div className="min-w-0">
          <p className="eyebrow">Close approach alert</p>
          <h2 className="mt-1 font-mono text-2xl font-bold tracking-wider text-(--level) uppercase @xl:text-3xl">
            {level.name}
          </h2>
          <LevelMeter score={level.score} />
          <Link
            to="/close-approach-info"
            onClick={trackLearnMore}
            className="mt-3 block w-fit text-sm text-link hover:underline"
          >
            How alert levels work <span aria-hidden>→</span>
          </Link>
        </div>
      </div>

      <p className="text-base leading-relaxed text-pretty text-muted-foreground @xl:text-lg">
        <Explanation assessment={assessment} earlierDates={earlierDates} />
      </p>

      <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-5 border-t border-(--level)/25 pt-5 @xl:grid-cols-4">
        <Stat label="Tracked">{assessment.totalTracked}</Stat>
        <Stat label={<span className="normal-case">PHAs</span>}>
          {assessment.totalPhas}
        </Stat>
        <Stat label="Closest object" unit="LD">
          {closestObject?.lunarDistances.toFixed(1)}
        </Stat>
        <Stat label="Fastest object" unit={SPEED_UNITS[unitSystem]}>
          {fastestKmPerSecond === undefined
            ? undefined
            : convertSpeed(fastestKmPerSecond, unitSystem).toFixed(1)}
        </Stat>
      </dl>
    </Card>
  );
}

function LevelMeter({ score }: { score: number }) {
  return (
    <div
      role="meter"
      aria-label="Alert level"
      aria-valuenow={score}
      aria-valuemin={1}
      aria-valuemax={MAX_SCORE}
      aria-valuetext={`${score} of ${MAX_SCORE}`}
      className="mt-3 flex gap-1"
    >
      {Array.from({ length: MAX_SCORE }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 w-6",
            index < score ? "bg-(--level)" : "bg-foreground/15"
          )}
        />
      ))}
    </div>
  );
}

/** Says which PHA set the level or, without one, which object passes closest */
function Explanation({ assessment, earlierDates }: AlertCardProps) {
  const { closestPha, closestObject } = assessment;
  const period = describePeriod(earlierDates);

  if (closestPha) {
    return (
      <>
        Closest potentially hazardous pass {period}:{" "}
        <PassSummary pass={closestPha} /> on <PassDate pass={closestPha} />.
      </>
    );
  }

  return (
    <>
      No potentially hazardous asteroids pass Earth {period}.
      {closestObject && (
        <>
          {" "}
          The closest object is <PassSummary pass={closestObject} /> away on{" "}
          <PassDate pass={closestObject} />.
        </>
      )}
    </>
  );
}

/** Says when a size is an estimate, so nobody takes it as measured */
const describeSize = (size: ClosePass["size"], system: UnitSystem) => {
  if (!size) return "size unknown";
  return size.kind === "measured"
    ? formatSize(size.meters, system)
    : `estimated ${formatSizeRange(size.minMeters, size.maxMeters, system)}`;
};

function PassSummary({ pass }: { pass: ClosePass }) {
  const { unitSystem } = useUnitSystem();

  return (
    <>
      <strong className="font-semibold text-foreground">{pass.name}</strong>,{" "}
      <span className="whitespace-nowrap">
        {describeSize(pass.size, unitSystem)}
      </span>
      ,{" "}
      <span className="text-(--level)">
        {pass.lunarDistances.toFixed(1)} lunar distances
      </span>
    </>
  );
}

function PassDate({ pass }: { pass: ClosePass }) {
  return (
    <span className="whitespace-nowrap">
      {formatUtcDate(pass.time, DATE_WITH_WEEKDAY)}
    </span>
  );
}

interface StatProps {
  label: ReactNode;
  unit?: string;
  children: ReactNode;
}

function Stat({ label, unit, children }: StatProps) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 font-mono text-2xl font-bold text-foreground">
        {children ?? "–"}
        {children !== undefined && unit && (
          <span className="text-sm text-subtle"> {unit}</span>
        )}
      </dd>
    </div>
  );
}
