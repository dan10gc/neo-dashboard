import { useState } from "react";

import { useCloseApproachesQuery } from "@/hooks/useCloseApproachesQuery";
import { useCurrentMinute } from "@/hooks/useNow";
import { getDataStatus } from "@/lib/data-status";
import { formatUtcDateRange } from "@/lib/dates";

const HOUR_MS = 60 * 60 * 1000;

/** The week to show, how old it is, and what to do when there is none. */
export const useWeek = () => {
  const {
    data,
    dataUpdatedAt,
    isError,
    isFetching,
    isFetchedAfterMount,
    refetch,
  } = useCloseApproachesQuery();
  const now = useCurrentMinute();
  const [isRetrying, setIsRetrying] = useState(false);

  // The page refreshes every 30 minutes, so it was hidden or asleep until now.
  // The data isn't old until this request says so
  const isCatchingUp =
    data !== undefined &&
    isFetching &&
    !isError &&
    now - dataUpdatedAt > HOUR_MS;

  const status = data && getDataStatus(data, now);
  const week = status?.week === "ended" ? undefined : data;

  // Not while a refresh repeats a failure, which would announce it again.
  // Without a connection the request waits, and isn't fetching
  const isLoading =
    !week && isFetching && (!isFetchedAfterMount || isRetrying || isCatchingUp);

  const tryAgain = () => {
    setIsRetrying(true);
    void refetch().finally(() => setIsRetrying(false));
  };

  return {
    /** `undefined` while loading, when nothing loads and when the week has ended */
    week,
    /** Such as "Updated 40m ago" */
    dataAge: week && status?.label,
    /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
    earlierDates:
      data && status?.week === "earlier" && !isCatchingUp
        ? formatUtcDateRange(data.start, data.end)
        : undefined,
    isLoading,
    /** Stays true during "Try again", until there is a week */
    isUnavailable: !week && (!isLoading || isRetrying),
    tryAgain,
  };
};
