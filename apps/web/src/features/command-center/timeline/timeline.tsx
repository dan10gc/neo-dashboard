import type { CloseApproaches } from "@neo-monitor/api-contract";
import { Pause, Play, RotateCcw } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";

import { Button } from "@/components/ui/button";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { DATE_WITH_WEEKDAY, formatUtcDate } from "@/lib/dates";
import { findClosestPass } from "@/lib/transformers";
import { cn } from "@/lib/utils";

import type { Timeline as TimelineControl } from "./create-timeline";
import { describeTime } from "./describe-time";
import {
  DAY_MS,
  HOUR_MS,
  type TrackingWindow,
  clampToWindow,
  getTrackingWindow,
} from "./tracking-window";

/** The time that a key moves the slider to, always on a whole hour */
const moveByKey = (
  key: string,
  time: number,
  { start, end }: TrackingWindow
) => {
  const hours = time / HOUR_MS;
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return (Math.floor(hours) + 1) * HOUR_MS;
    case "ArrowLeft":
    case "ArrowDown":
      return (Math.ceil(hours) - 1) * HOUR_MS;
    case "PageUp":
      return Math.round(hours) * HOUR_MS + DAY_MS;
    case "PageDown":
      return Math.round(hours) * HOUR_MS - DAY_MS;
    case "Home":
      return start;
    case "End":
      return end;
    default:
      return null;
  }
};

interface TimelineProps {
  timeline: TimelineControl;
  week: CloseApproaches;
  /** The real time, as a Unix timestamp in ms */
  now: number;
  /** The designation of the open asteroid */
  selected: string | null;
}

/** Plays the week, or moves to any hour of it. The clock is in UTC */
export function Timeline({ timeline, week, now, selected }: TimelineProps) {
  const { time, isNow, isPlaying, announced } = useSyncExternalStore(
    timeline.subscribe,
    timeline.getView
  );
  const trackingWindow = getTrackingWindow(week);
  const { start, end } = trackingWindow;
  const label = describeTime(time, end);

  const [playLabel, PlayIcon] = isPlaying
    ? (["Pause", Pause] as const)
    : time === end
      ? (["Replay", RotateCcw] as const)
      : (["Play", Play] as const);

  return (
    <Frame>
      <Button
        variant="outline"
        className="h-11 w-22 px-2 wide:w-24"
        onClick={() => (isPlaying ? timeline.pause({ isAnnounced: true }) : timeline.play())}
      >
        <PlayIcon aria-hidden />
        {playLabel}
      </Button>
      <p
        data-testid="timeline-clock"
        className="min-w-0 flex-1 font-mono text-xs text-foreground wide:order-1 wide:w-50 wide:flex-none wide:text-right wide:text-[13px]"
      >
        {isNow && (
          <span className="max-wide:block">
            <span className="font-semibold">Now</span>
            <span className="max-wide:sr-only"> · </span>
          </span>
        )}
        <span>{label}</span>
      </p>
      <Button
        variant="ghost"
        // Not `disabled`, which would drop the focus when it's pressed
        aria-disabled={isNow}
        onClick={() => !isNow && timeline.backToNow()}
        className="h-11 px-2 text-link aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-subtle wide:order-2"
      >
        Back to now
      </Button>

      <div className="relative h-15 w-full wide:w-auto wide:flex-1">
        <Days {...trackingWindow} />
        <Marks
          week={week}
          trackingWindow={trackingWindow}
          now={now}
          selected={selected}
        />
        <Slider
          timeline={timeline}
          start={start}
          end={end}
          valueText={isNow ? `Now, ${label}` : label}
        />
      </div>

      {/* Always rendered, so screen readers announce the text when it changes.
          A sheet hides the page from them, except for what has `aria-live` */}
      <span role="status" aria-live="polite" className="sr-only">
        {announced &&
          `${announced.isNow ? "Now, " : ""}${describeTime(announced.time, end)}`}
      </span>
    </Frame>
  );
}

/** Keeps the timeline's space while the week loads */
export const TimelinePlaceholder = () => (
  <Frame>
    <div data-testid="timeline-placeholder" className="h-11 w-full wide:h-15" />
    <div className="h-15 w-full wide:hidden" />
  </Frame>
);

/** In two rows under 1100px, with the track in the second */
const Frame = ({ children }: { children: ReactNode }) => {
  const isMotionReduced = useMediaQuery(REDUCED_MOTION_QUERY);
  return (
    <div
      role="group"
      aria-label="Timeline"
      className="shrink-0 border-t border-border bg-card px-4 pt-1.5 pb-1 wide:px-6"
    >
      <div className="flex flex-wrap items-center gap-x-2 wide:flex-nowrap wide:gap-x-5">
        {children}
      </div>
      {isMotionReduced && (
        <p className="pb-1 text-xs text-muted-foreground">
          Reduced motion is on, so time moves in 6-hour steps.
        </p>
      )}
    </div>
  );
};

interface SliderProps extends TrackingWindow {
  timeline: TimelineControl;
  valueText: string;
}

/**
 * The browser's own slider, as touch screen readers can move it. Its value is in
 * hours since the start of the week, and Play sets it without rendering.
 */
function Slider({ timeline, start, end, valueText }: SliderProps) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const showTime = () => {
      if (!ref.current) return;
      ref.current.value = String((timeline.getTime() - start) / HOUR_MS);
    };
    showTime();
    return timeline.subscribe(showTime);
  }, [timeline, start, end]);

  const onKeyDown = (event: KeyboardEvent) => {
    // Such as Alt and an arrow, which goes back a page
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const time = moveByKey(event.key, timeline.getView().time, { start, end });
    if (time === null) return;
    event.preventDefault();
    timeline.moveTo(time);
  };

  return (
    <input
      ref={ref}
      type="range"
      aria-label="Time shown"
      aria-valuetext={valueText}
      min={0}
      max={(end - start) / HOUR_MS}
      // Now is between two hours. Dragging is rounded here instead
      step="any"
      defaultValue={0}
      onChange={(event) =>
        timeline.moveTo(start + Math.round(event.target.valueAsNumber) * HOUR_MS)
      }
      // Before it moves, or Play would pull the handle away
      onPointerDown={() => timeline.pause()}
      onKeyDown={onKeyDown}
      className="timeline-slider absolute top-0 -left-2 h-11 w-[calc(100%+1rem)]"
    />
  );
}

/** The slider reads out its date, so these are only to look at */
const Days = ({ start, end }: TrackingWindow) => (
  <div
    aria-hidden
    className="absolute inset-x-0 bottom-0 flex font-mono text-[11px] leading-4 text-subtle"
  >
    {Array.from({ length: (end - start) / DAY_MS }, (_, day) => {
      const date = start + day * DAY_MS;
      return (
        <span
          key={date}
          className="min-w-0 flex-1 overflow-hidden border-l border-border pl-1 whitespace-nowrap"
        >
          <span className="wide:hidden">
            {formatUtcDate(date, { weekday: "short" })}{" "}
            {formatUtcDate(date, { day: "numeric" })}
          </span>
          <span className="max-wide:hidden">
            {formatUtcDate(date, DATE_WITH_WEEKDAY)}
          </span>
        </span>
      );
    })}
  </div>
);

/** In the scene's colors. The first that fits an asteroid wins */
const MARK_LOOKS = {
  selected: "z-2 size-3.5 rounded-full border-2 border-foreground",
  closest: "z-1 h-5 w-0.5 outline-1 outline-foreground",
  pha: "z-1 h-5 w-0.5",
  other: "h-3 w-px opacity-60",
};

interface MarksProps {
  week: CloseApproaches;
  trackingWindow: TrackingWindow;
  now: number;
  selected: string | null;
}

/** Each pass at its closest time, and Now. "All passes" has the same as text */
const Marks = ({ week, trackingWindow, now, selected }: MarksProps) => {
  const closest = findClosestPass(week.passes)?.designation;
  const { start, end } = trackingWindow;
  const left = (time: number) => `${((time - start) / (end - start)) * 100}%`;

  return (
    <div
      aria-hidden
      data-testid="timeline-marks"
      // `isolate` keeps them all behind the handle
      className="pointer-events-none absolute inset-x-0 top-0 isolate h-11"
    >
      {week.passes.map(({ designation, closestAt, isPha }) => {
        const isSelected = designation === selected;
        const look = isSelected
          ? "selected"
          : designation === closest
            ? "closest"
            : isPha
              ? "pha"
              : "other";
        return (
          <span
            key={designation}
            data-pass={designation}
            data-look={look}
            style={{ left: left(Date.parse(closestAt)) }}
            className={cn(
              "absolute top-1/2 -translate-1/2",
              isPha ? "bg-pha" : "bg-other",
              MARK_LOOKS[look]
            )}
          />
        );
      })}
      <span
        data-testid="timeline-now"
        style={{ left: left(clampToWindow(now, trackingWindow)) }}
        className="absolute top-0 -translate-x-1/2 border-x-4 border-t-[6px] border-x-transparent border-t-link"
      />
    </div>
  );
};
