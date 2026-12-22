import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";

import { Card } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import { formatUtcDate } from "@/lib/dates";
import type { CloseApproachAssessment, ClosePass } from "@/lib/transformers";
import { formatSize } from "@/lib/units";
import { cn } from "@/lib/utils";

const MAX_SCORE = 5;

interface AlertCardProps {
  assessment: CloseApproachAssessment;
}

/** Explains the week at a glance: the alert level, why it was chosen and four stats. */
export function AlertCard({ assessment }: AlertCardProps) {
  const { level, closestObject, fastestKmPerSecond } = assessment;

  const trackLearnMore = () =>
    trackEvent("close_approach_learn_more_clicked", {
      alert_level: level.name,
      alert_score: level.score,
      total_hazardous: assessment.totalHazardous,
      source: "close_approach_assessment_card",
    });

  return (
    <Card
      role="region"
      aria-label="Close approach alert"
      style={{ "--level": `var(--level-${level.score})` } as CSSProperties}
      className="border-(--level)/35 bg-[color-mix(in_srgb,var(--level)_9%,var(--card))] p-6"
    >
      <div className="flex items-center gap-5 sm:gap-7">
        <div
          aria-hidden
          className="font-mono text-8xl leading-none font-bold text-(--level) sm:text-9xl"
        >
          {level.score}
        </div>
        <div className="min-w-0">
          <p className="eyebrow">Close approach alert</p>
          <h3 className="mt-1 font-mono text-2xl font-bold tracking-wider text-(--level) uppercase sm:text-3xl">
            {level.name}
          </h3>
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

      <p className="text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
        <Explanation assessment={assessment} />
      </p>

      <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-5 border-t border-(--level)/25 pt-5 sm:grid-cols-4">
        <Stat label="Tracked">{assessment.totalTracked}</Stat>
        <Stat label={<span className="normal-case">PHAs</span>}>
          <span className="text-pha">{assessment.totalHazardous}</span>
        </Stat>
        <Stat label="Closest object" unit="LD">
          {closestObject?.lunarDistances.toFixed(1)}
        </Stat>
        <Stat label="Fastest object" unit="km/s">
          {fastestKmPerSecond?.toFixed(1)}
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
function Explanation({ assessment }: AlertCardProps) {
  const { closestPha, closestObject } = assessment;

  if (closestPha) {
    return (
      <>
        Closest potentially hazardous pass this week:{" "}
        <PassSummary pass={closestPha} /> on <PassDate pass={closestPha} />.
      </>
    );
  }

  return (
    <>
      No potentially hazardous asteroids pass Earth this week.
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

function PassSummary({ pass }: { pass: ClosePass }) {
  return (
    <>
      <strong className="font-semibold text-foreground">{pass.name}</strong>,{" "}
      <span className="whitespace-nowrap">{formatSize(pass.diameter)}</span>,{" "}
      <span className="text-(--level)">
        {pass.lunarDistances.toFixed(1)} lunar distances
      </span>
    </>
  );
}

function PassDate({ pass }: { pass: ClosePass }) {
  return (
    <span className="whitespace-nowrap">
      {formatUtcDate(pass.date, {
        weekday: "short",
        month: "short",
        day: "numeric",
      })}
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
