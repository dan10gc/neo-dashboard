import { ChevronDown, Satellite } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";
import { useNow } from "@/hooks/useNow";
import { type DataStatus, getDataStatus } from "@/lib/data-status";
import {
  DATE_WITH_YEAR,
  formatUtcDateRange,
  formatUtcTime,
} from "@/lib/dates";
import { getUpcomingCounts } from "@/lib/transformers/transformers";
import { cn } from "@/lib/utils";

interface HeaderProps {
  /** Undefined while the first request is loading */
  data: TransformedNeoData | undefined;
  /** When the data was last fetched (Unix timestamp in ms) */
  dataUpdatedAt: number;
  /** Whether the last request failed, so the data is from an earlier one */
  updateFailed: boolean;
}

/**
 * The dashboard's title and telemetry. The telemetry panel is always visible on
 * desktop. On mobile it's behind a button, below a one-line summary.
 */
export const Header = ({ data, dataUpdatedAt, updateFailed }: HeaderProps) => {
  const now = useNow();
  const panelId = useId();
  // Not remembered: an open panel would push the alert card down on every visit
  const [isOpen, setIsOpen] = useState(false);

  const readouts = data && {
    window: data.trackingWindow,
    upcoming: getUpcomingCounts(data.data, now),
    status: getDataStatus({ dataUpdatedAt, updateFailed, now }),
  };

  return (
    <header>
      <div className="flex h-11 items-center justify-between gap-3 border-b border-border px-6 lg:hidden">
        <div className="truncate font-mono text-[11px] tracking-tight uppercase text-muted-foreground">
          {readouts ? (
            <>
              <StatusLabel isLive={readouts.status.isLive} /> ·{" "}
              {/* No spaces around the dash, to fit narrow screens */}
              {formatUtcDateRange(
                readouts.window.startDate,
                readouts.window.endDate
              ).replace(/\s*–\s*/, "–")}{" "}
              · {readouts.upcoming.total} upcoming
            </>
          ) : (
            <ValueSkeleton>● Live · Dec 21–27 · 40 upcoming</ValueSkeleton>
          )}
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((open) => !open)}
          className="-mr-2 flex h-full shrink-0 items-center gap-1 pr-2 font-mono text-[11px] font-medium uppercase tracking-wider text-link"
        >
          Telemetry
          <ChevronDown
            aria-hidden
            className={cn("size-3.5", isOpen && "rotate-180")}
          />
        </button>
      </div>

      <div className="px-6 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:pt-8">
        <div className="hidden items-center gap-4 lg:flex">
          <Satellite aria-hidden className="size-9 shrink-0 text-bracket" />
          <div>
            <h1 className="font-mono text-3xl font-bold uppercase tracking-wider xl:text-4xl">
              Near-Earth Objects Monitor
            </h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Real-time asteroid tracking · Powered by NASA NeoWs
            </p>
          </div>
        </div>

        <section
          id={panelId}
          aria-label="Telemetry"
          className={cn(
            "pt-4 lg:w-92 lg:shrink-0 lg:pt-0",
            isOpen
              ? "max-lg:motion-safe:animate-in max-lg:fade-in max-lg:slide-in-from-top-2"
              : "max-lg:hidden"
          )}
        >
          <Card className="gap-1 px-4 py-4 lg:px-5">
            <p aria-hidden className="eyebrow">
              {"// Telemetry"}
            </p>
            <dl className="divide-y divide-border/60">
              <Readout label="Tracking window">
                {readouts ? (
                  <>
                    {formatUtcDateRange(
                      readouts.window.startDate,
                      readouts.window.endDate,
                      DATE_WITH_YEAR
                    )}{" "}
                    <span className="text-[10px] leading-none font-medium text-subtle">
                      UTC
                    </span>
                  </>
                ) : (
                  <ValueSkeleton>Dec 21 – 27, 2026 UTC</ValueSkeleton>
                )}
              </Readout>
              <Readout label="Upcoming">
                {readouts ? (
                  `${readouts.upcoming.total} · ${readouts.upcoming.phas} PHA`
                ) : (
                  <ValueSkeleton>40 · 3 PHA</ValueSkeleton>
                )}
              </Readout>
              <Readout label="Feed">NASA NeoWs</Readout>
              <Readout label="Status">
                {readouts ? (
                  <Status {...readouts.status} />
                ) : (
                  <ValueSkeleton>● Live · just now</ValueSkeleton>
                )}
              </Readout>
              <Readout label="UTC">
                {/* Off, so screen readers don't read out every second */}
                <span aria-live="off">{formatUtcTime(now)}</span>
              </Readout>
            </dl>
          </Card>
        </section>
      </div>
    </header>
  );
};

const Readout = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-2 py-2">
    <dt className="eyebrow shrink-0 text-[11px]">{label}</dt>
    <dd className="text-right font-mono text-[13px] leading-5 font-semibold uppercase">
      {children}
    </dd>
  </div>
);

/** Invisible text, so the placeholder is the size of the value it stands in for */
const ValueSkeleton = ({ children }: { children: string }) => (
  <Skeleton
    aria-hidden
    className="inline rounded-sm text-transparent select-none"
  >
    {children}
  </Skeleton>
);

const statusColor = (isLive: boolean) => (isLive ? "text-live" : "text-subtle");

const StatusLabel = ({ isLive }: Pick<DataStatus, "isLive">) => (
  <span className={cn("font-semibold", statusColor(isLive))}>
    <span aria-hidden>● </span>
    <span>{isLive ? "LIVE" : "DELAYED"}</span>
  </span>
);

const Status = ({ isLive, age }: DataStatus) => (
  <span className={statusColor(isLive)}>
    <StatusLabel isLive={isLive} /> · <span className="normal-case">{age}</span>
  </span>
);
