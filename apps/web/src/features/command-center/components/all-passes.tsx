import type { CloseApproaches } from "@neo-monitor/api-contract";
import { type RefObject, useEffect, useRef } from "react";

import {
  DATE_WITH_WEEKDAY,
  describePeriod,
  formatUtcDate,
  formatUtcMinute,
} from "@/lib/dates";
import { type ListedPass, groupPassesByDay } from "@/lib/transformers";
import { formatAu, formatLd } from "@/lib/units";

import { ClosestBadge, KindBadge } from "./pass-badges";

/** Where someone left the list to open an asteroid */
export interface ListPlace {
  designation: string;
  scrollTop: number;
}

interface AllPassesProps extends Pick<CloseApproaches, "passes"> {
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  /** The element that scrolls the list */
  scrollRef: RefObject<HTMLElement | null>;
  /** Where to start, for someone who comes back to the list */
  initialPlace?: ListPlace;
  onPick: (place: ListPlace) => void;
}

/** Every tracked pass of the week, including those that have already happened */
export function AllPasses({
  passes,
  earlierDates,
  scrollRef,
  initialPlace,
  onPick,
}: AllPassesProps) {
  const initialRowRef = useRef<HTMLButtonElement>(null);
  const initialScrollTop = initialPlace?.scrollTop;
  useEffect(() => {
    if (initialScrollTop === undefined) return;
    scrollRef.current?.scrollTo({ top: initialScrollTop, behavior: "instant" });
    initialRowRef.current?.focus({ preventScroll: true });
  }, [initialScrollTop, scrollRef]);

  if (passes.length === 0) {
    return (
      <p className="pt-6 text-muted-foreground">
        No tracked asteroids pass Earth {describePeriod(earlierDates)}.
      </p>
    );
  }

  return groupPassesByDay({ passes }).map((day) => (
    <section key={day.date}>
      <h3 className="eyebrow sticky top-0 z-10 border-b border-border bg-card pt-5 pb-2">
        {formatUtcDate(day.date, DATE_WITH_WEEKDAY)}
      </h3>
      <ul className="divide-y divide-border">
        {day.passes.map((pass) => (
          <li key={pass.designation}>
            <PassRow
              ref={
                pass.designation === initialPlace?.designation
                  ? initialRowRef
                  : undefined
              }
              pass={pass}
              isThisWeek={!earlierDates}
              onClick={() =>
                onPick({
                  designation: pass.designation,
                  scrollTop: scrollRef.current?.scrollTop ?? 0,
                })
              }
            />
          </li>
        ))}
      </ul>
    </section>
  ));
}

interface PassRowProps {
  ref?: RefObject<HTMLButtonElement | null>;
  pass: ListedPass;
  isThisWeek: boolean;
  onClick: () => void;
}

function PassRow({ ref, pass, isThisWeek, onClick }: PassRowProps) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className="group flex w-full cursor-pointer items-start justify-between gap-4 rounded-md py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono font-semibold text-foreground group-hover:text-link">
            {pass.name}
          </span>{" "}
          <KindBadge isPha={pass.isPha} />{" "}
          {pass.isClosestThisWeek && <ClosestBadge isThisWeek={isThisWeek} />}
        </span>{" "}
        <time
          dateTime={pass.closestAt}
          className="mt-1 block font-mono text-sm text-muted-foreground"
        >
          {formatUtcDate(pass.closestAt)}, {formatUtcMinute(pass.closestAt)} UTC
        </time>
      </span>{" "}
      <span className="shrink-0 text-right font-mono whitespace-nowrap">
        <span className="font-bold text-foreground">
          {formatLd(pass.lunarDistances)}
        </span>{" "}
        <span className="mt-1 block text-xs text-subtle">
          {formatAu(pass.missDistanceAu)}
        </span>
      </span>
    </button>
  );
}
