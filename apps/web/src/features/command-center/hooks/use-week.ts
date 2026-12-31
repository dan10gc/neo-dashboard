import { useState } from "react";

import { useCloseApproachesQuery } from "@/hooks/useCloseApproachesQuery";
import { useCurrentMinute } from "@/hooks/useNow";
import { getDataStatus } from "@/lib/data-status";
import { formatUtcDateRange } from "@/lib/dates";

/** The week to show, how old it is, and what to do when there is none. */
export const useWeek = () => {
  const {
    data,
    isFetching,
    isFetchedAfterMount,
    refetch,
  } = useCloseApproachesQuery();
  const now = useCurrentMinute();
  const [isRetrying, setIsRetrying] = useState(false);

  const status = data && getDataStatus(data, now);
  const week = status?.week === "ended" ? undefined : data;

  // Not while a refresh repeats a failure, which would announce it again.
  // Without a connection the request waits, and isn't fetching
  const isLoading =
    !week && isFetching && (!isFetchedAfterMount || isRetrying);

  const tryAgain = () => {
    setIsRetrying(true);
    void refetch().finally(() => setIsRetrying(false));
  };

  return {
    /** `undefined` while loading, when nothing loads and when the week has ended */
    week,
    /** The current time, in minutes since the start of the week */
    minute: week ? (now - Date.parse(week.start)) / 60_000 : 0,
    /** Such as "Updated 40m ago" */
    dataAge: week && status?.label,
    /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
    earlierDates:
      data && status?.week === "earlier"
        ? formatUtcDateRange(data.start, data.end)
        : undefined,
    isLoading,
    /** Stays true during "Try again", until there is a week */
    isUnavailable: !week && (!isLoading || isRetrying),
    tryAgain,
  };
};
