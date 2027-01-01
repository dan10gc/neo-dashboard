import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";
import { Crosshair, Ruler } from "lucide-react";
import { type ReactNode, useMemo, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useUnitSystem } from "@/hooks/useUnitSystem";
import { DATE_WITH_WEEKDAY, formatUtcDate, formatUtcMinute } from "@/lib/dates";
import {
  type DayDistance,
  describeDistanceAt,
  describeDistanceUncertainty,
  describePath,
  describeTimeUncertainty,
  describeVisibility,
  findClosestPass,
  toLunarDistances,
} from "@/lib/transformers";
import {
  type UnitSystem,
  formatAu,
  formatLd,
  formatSize,
  formatSizeRange,
  formatSpeed,
} from "@/lib/units";

import type { ShownClock } from "../timeline/create-timeline";
import { describeTime } from "../timeline/describe-time";
import { getTrackingWindow } from "../timeline/tracking-window";

import { ClosestBadge, KindBadge } from "./pass-badges";
import { ShareButton } from "./share-button";
import { WeekCurve } from "./week-curve";

interface AsteroidDetailsProps {
  week: CloseApproaches;
  pass: Pass;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  /** Keep the same object. The distance follows its time */
  timeline: ShownClock;
  /** Moves the time shown to the pass, and turns the scene to the asteroid */
  onGoToClosest: () => void;
  isTrueScale: boolean;
  onOpenTrueScale: () => void;
  onCloseTrueScale: () => void;
}

/** Every fact about one asteroid's pass, as text */
export function AsteroidDetails({
  week,
  pass,
  earlierDates,
  timeline,
  onGoToClosest,
  isTrueScale,
  onOpenTrueScale,
  onCloseTrueScale,
}: AsteroidDetailsProps) {
  const { unitSystem } = useUnitSystem();
  const path = useMemo(() => describePath(week, pass), [week, pass]);
  const isClosest =
    findClosestPass(week.passes)?.designation === pass.designation;

  return (
    <div className="space-y-5 pt-5">
      <div className="space-y-2">
        <h3 className="font-mono text-[22px] leading-tight font-bold text-foreground">
          {pass.fullName}
        </h3>{" "}
        <p className="flex flex-wrap gap-2">
          <KindBadge isPha={pass.isPha} />{" "}
          {isClosest && <ClosestBadge isThisWeek={!earlierDates} />}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
        <Fact
          label="Miss distance"
          notes={[
            formatAu(pass.missDistanceAu.best),
            describeDistanceUncertainty(pass.missDistanceAu),
          ]}
        >
          {formatLd(toLunarDistances(pass))}
        </Fact>
        <Fact
          label="Closest"
          notes={[
            `${formatUtcMinute(pass.closestAt)} UTC`,
            describeTimeUncertainty(pass.closestAtSigma),
          ]}
        >
          {formatUtcDate(pass.closestAt, DATE_WITH_WEEKDAY)}
        </Fact>
      </dl>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {path && (
          <>
            <Button
              variant="outline"
              className="h-11"
              onClick={isTrueScale ? onCloseTrueScale : onOpenTrueScale}
            >
              <Ruler aria-hidden />
              {isTrueScale ? "Back to compressed view" : "See true scale"}
            </Button>
            <Button variant="outline" className="h-11" onClick={onGoToClosest}>
              <Crosshair aria-hidden />
              Go to closest approach
            </Button>
          </>
        )}
        <ShareButton key={pass.designation} pass={pass} />
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
        <Fact label="Speed">
          {formatSpeed(pass.speedKmPerSecond, unitSystem)}
        </Fact>
        <SizeFact size={pass.size} unitSystem={unitSystem} />
        <DistanceFact week={week} pass={pass} timeline={timeline} />
      </dl>

      {path ? (
        <>
          <Section title="Distance for each day">
            <WeekCurve
              curve={path.curve}
              days={path.days}
              isPha={pass.isPha}
              isUncertain={path.uncertainty !== null}
            />
            <DayDistances days={path.days} />
          </Section>
          <Section title="Direction">
            <p>{path.direction}</p>
          </Section>
          <Section title="Path shape">
            <p>{path.shape}</p>
          </Section>
          {path.uncertainty && (
            <Section title="Uncertain path">
              <p>{path.uncertainty}</p>
            </Section>
          )}
        </>
      ) : (
        <Section title="Path">
          <p>Path not available</p>
        </Section>
      )}

      <Section title="Can I see it?">
        <p>{describeVisibility(pass.brightestMagnitude)}.</p>
      </Section>
      {pass.isPha && (
        <Section title="What PHA means">
          <p>
            “Potentially hazardous” describes an asteroid's size and orbit. It
            doesn't mean an impact is expected.
          </p>
        </Section>
      )}
      {path && (
        <p className="border-t border-border pt-5 text-sm text-subtle">
          Positions calculated by NASA's JPL
        </p>
      )}
    </div>
  );
}

/** By itself, so only this renders each time the clock changes */
function DistanceFact({
  week,
  pass,
  timeline,
}: Pick<AsteroidDetailsProps, "week" | "pass" | "timeline">) {
  const { time } = useSyncExternalStore(timeline.subscribe, timeline.getView);
  const distance = describeDistanceAt(week, pass, time);
  if (!distance) return null;

  const { end } = getTrackingWindow(week);
  return (
    <Fact
      label={`Distance at ${describeTime(time, end)}`}
      notes={[formatAu(distance.distanceAu)]}
      // On one line, so nothing below it moves during Play
      className="col-span-2"
    >
      {formatLd(distance.lunarDistances)}
    </Fact>
  );
}

interface FactProps {
  label: string;
  notes?: string[];
  className?: string;
  children: ReactNode;
}

function Fact({ label, notes = [], className, children }: FactProps) {
  return (
    <div className={className}>
      <dt className="eyebrow">{label}</dt>{" "}
      <dd className="mt-1 font-mono text-foreground">
        {children}{" "}
        {notes.map((note) => (
          <span key={note} className="block text-[13px] text-subtle">
            {note}{" "}
          </span>
        ))}
      </dd>
    </div>
  );
}

function SizeFact({
  size,
  unitSystem,
}: Pick<Pass, "size"> & { unitSystem: UnitSystem }) {
  if (!size) return <Fact label="Size">Size unknown</Fact>;

  return size.kind === "measured" ? (
    <Fact label="Size" notes={["measured"]}>
      {formatSize(size.meters, unitSystem)}
    </Fact>
  ) : (
    <Fact label="Size" notes={["estimated from brightness"]}>
      {formatSizeRange(size.minMeters, size.maxMeters, unitSystem)}
    </Fact>
  );
}

function DayDistances({ days }: { days: DayDistance[] }) {
  return (
    <dl className="divide-y divide-border font-mono">
      {days.map((day) => (
        <div key={day.date} className="flex items-baseline gap-3 py-1.5">
          <dt className="flex-1">{formatUtcDate(day.date, DATE_WITH_WEEKDAY)}</dt>{" "}
          <dd className="text-right whitespace-nowrap text-foreground">
            {formatLd(day.lunarDistances)}{" "}
            <span className="ml-2 text-xs text-subtle">
              {formatAu(day.missDistanceAu)}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
      <h4 className="mb-2 font-mono text-[13px] font-bold tracking-widest text-foreground uppercase">
        {title}
      </h4>{" "}
      {children}
    </section>
  );
}
