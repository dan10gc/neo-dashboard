import type { CloseApproaches } from "@neo-monitor/api-contract";

import { Badge } from "@/components/ui/badge";
import {
  DATE_WITH_WEEKDAY,
  describePeriod,
  formatUtcDate,
  formatUtcTime,
} from "@/lib/dates";
import { type ListedPass, groupPassesByDay } from "@/lib/transformers";
import { formatAu } from "@/lib/units";
import { cn } from "@/lib/utils";

const CHIP = "rounded-[3px] font-mono font-semibold tracking-wider uppercase";

interface AllPassesProps extends Pick<CloseApproaches, "passes"> {
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
}

/** Every tracked pass of the week, including those that have already happened */
export function AllPasses({ passes, earlierDates }: AllPassesProps) {
  if (passes.length === 0) {
    return (
      <p className="pt-6 text-muted-foreground">
        No tracked asteroids pass Earth {describePeriod(earlierDates)}.
      </p>
    );
  }

  return groupPassesByDay({ passes }).map((day) => (
    <section key={day.date}>
      <h3 className="eyebrow sticky top-0 border-b border-border bg-card pt-5 pb-2">
        {formatUtcDate(day.date, DATE_WITH_WEEKDAY)}
      </h3>
      <ul className="divide-y divide-border">
        {day.passes.map((pass) => (
          <PassRow
            key={pass.designation}
            pass={pass}
            closestLabel={earlierDates ? "Closest" : "Closest this week"}
          />
        ))}
      </ul>
    </section>
  ));
}

interface PassRowProps {
  pass: ListedPass;
  closestLabel: string;
}

function PassRow({ pass, closestLabel }: PassRowProps) {
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono font-semibold text-foreground">{pass.name}</span>{" "}
          <Kind isPha={pass.isPha} />{" "}
          {pass.isClosestThisWeek && (
            <Badge
              variant="outline"
              className={cn(CHIP, "border-foreground/50 bg-foreground/10")}
            >
              {closestLabel}
            </Badge>
          )}
        </p>{" "}
        <time
          dateTime={pass.closestAt}
          className="mt-1 block font-mono text-sm text-muted-foreground"
        >
          {formatUtcDate(pass.closestAt)},{" "}
          {formatUtcTime(Date.parse(pass.closestAt)).slice(0, 5)} UTC
        </time>
      </div>{" "}
      <p className="shrink-0 text-right font-mono whitespace-nowrap">
        <span className="font-bold text-foreground">
          {pass.lunarDistances.toFixed(1)} LD
        </span>{" "}
        <span className="mt-1 block text-xs text-subtle">
          {formatAu(pass.missDistanceAu)}
        </span>
      </p>
    </li>
  );
}

/** The shape says the same as the colour: see docs/adr/0002 */
function Kind({ isPha }: { isPha: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        CHIP,
        isPha
          ? "border-pha/50 bg-pha/10 text-pha"
          : "border-other/50 bg-other/10 text-other-foreground"
      )}
    >
      <span aria-hidden>{isPha ? "◆" : "●"}</span> {isPha ? "PHA" : "Other"}
    </Badge>
  );
}
