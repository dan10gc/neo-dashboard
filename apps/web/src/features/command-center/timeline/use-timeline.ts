import type { CloseApproaches } from "@neo-monitor/api-contract";
import { useEffect, useLayoutEffect, useState } from "react";

import { MINUTES_PER_DAY, countDays } from "@/lib/transformers";

import { createTimeline } from "./create-timeline";

/**
 * The page's timeline. It keeps the time shown when new data arrives.
 *
 * @param isCovered - Whether something covers the pause button, which pauses it
 */
export const useTimeline = (
  week: CloseApproaches | undefined,
  now: number,
  isCovered: boolean
) => {
  const [timeline] = useState(createTimeline);

  const start = week && Date.parse(week.start);
  const end = week && start! + countDays(week) * MINUTES_PER_DAY * 60_000;
  // Before the next paint, so nothing shows the week at an old time
  useLayoutEffect(() => {
    if (start !== undefined && end !== undefined) {
      timeline.update({ start, end }, now);
    }
  }, [timeline, start, end, now]);

  const hasWeek = week !== undefined;
  useEffect(() => {
    if (isCovered || !hasWeek) timeline.pause({ isAnnounced: false });
  }, [timeline, isCovered, hasWeek]);
  useEffect(
    () => () => timeline.pause({ isAnnounced: false }),
    [timeline]
  );

  return timeline;
};
