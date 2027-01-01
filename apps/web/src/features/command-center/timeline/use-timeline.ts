import type { CloseApproaches } from "@neo-monitor/api-contract";
import { useEffect, useLayoutEffect, useState } from "react";

import { createTimeline } from "./create-timeline";
import { getTrackingWindow } from "./tracking-window";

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

  // Before the next paint, so nothing shows the week at an old time
  useLayoutEffect(() => {
    if (week) timeline.update(getTrackingWindow(week), now);
  }, [timeline, week, now]);

  const hasWeek = week !== undefined;
  useEffect(() => {
    if (isCovered || !hasWeek) timeline.pause();
  }, [timeline, isCovered, hasWeek]);
  useEffect(() => () => timeline.pause(), [timeline]);

  return timeline;
};
