import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DESKTOP_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { useCurrentMinute } from "@/hooks/useNow";
import { useUnitSystem } from "@/hooks/useUnitSystem";
import type { CloseApproach } from "@/lib/transformers/transformers";
import { cn } from "@/lib/utils";

import { ApproachList, ApproachTable } from "./approach-rows";

const INITIAL_ROWS = { desktop: 10, mobile: 3 };

interface CloseApproachesProps {
  /** Every pass in the tracking window, in date order */
  approaches: CloseApproach[];
}

/**
 * Opens on the next upcoming passes and expands to the whole tracking window.
 * See docs/adr/0003.
 */
export const CloseApproaches = ({ approaches }: CloseApproachesProps) => {
  const headingId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const now = useCurrentMinute();
  const { unitSystem } = useUnitSystem();
  const [showsAll, setShowsAll] = useState(false);
  const [phaOnly, setPhaOnly] = useState(false);

  const next = approaches
    .filter(({ time }) => time > now)
    .slice(0, isDesktop ? INITIAL_ROWS.desktop : INITIAL_ROWS.mobile);

  const getRows = () => {
    // The filter searches the whole week, whether or not it is expanded
    if (phaOnly) return approaches.filter(({ isPha }) => isPha);
    return showsAll ? approaches : next;
  };
  const rows = getRows();

  const getEmptyMessage = () => {
    if (approaches.length === 0) return "No objects pass near Earth this week";
    if (phaOnly) return "No potentially hazardous asteroids this week";
    return "No more passes this week";
  };

  const toggleShowsAll = () => {
    flushSync(() => setShowsAll(!showsAll));
    // Collapsing can leave the reader far below the table
    if (showsAll) cardRef.current?.scrollIntoView({ block: "nearest" });
  };

  const Rows = isDesktop ? ApproachTable : ApproachList;

  return (
    <Card
      ref={cardRef}
      role="region"
      aria-labelledby={headingId}
      className="gap-0 py-0"
    >
      <div className="flex h-18 items-center justify-between gap-3 border-b px-4 lg:px-6">
        <div className="min-w-0 lg:flex lg:items-baseline lg:gap-3">
          <h3 id={headingId} className="section-title">
            Close approaches
          </h3>
          <p className="text-xs text-subtle lg:text-sm">
            {isDesktop
              ? `sorted by date · ${phaOnly ? `${rows.length} of ` : ""}${approaches.length} objects`
              : "Dates in UTC"}
          </p>
        </div>
        {approaches.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            aria-pressed={phaOnly}
            onClick={() => setPhaOnly(!phaOnly)}
            className={cn(
              phaOnly &&
                "border-pha bg-pha/15 text-pha hover:bg-pha/25 hover:text-pha dark:border-pha dark:bg-pha/15 dark:hover:bg-pha/25"
            )}
          >
            PHA only
          </Button>
        )}
      </div>

      {rows.length > 0 ? (
        <Rows approaches={rows} now={now} unitSystem={unitSystem} />
      ) : (
        <p className="px-6 py-12 text-center text-sm text-muted-foreground">
          {getEmptyMessage()}
        </p>
      )}

      {!phaOnly && approaches.length > next.length && (
        <div className="border-t p-2">
          <Button
            variant="ghost"
            onClick={toggleShowsAll}
            className="w-full text-link hover:text-link"
          >
            {showsAll ? "Show less" : `Show all ${approaches.length}`}
          </Button>
        </div>
      )}
    </Card>
  );
};
