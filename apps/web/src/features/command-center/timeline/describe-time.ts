import { formatUtcDate, formatUtcMinute } from "@/lib/dates";

/**
 * Says the time shown, such as "Dec 26, 17:00 UTC". The end of the week is the last
 * day's 24:00, as the next day isn't in the week.
 */
export const describeTime = (time: number, weekEnd: number) => {
  const [date, clock] =
    time === weekEnd
      ? [formatUtcDate(time - 1), "24:00"]
      : [formatUtcDate(time), formatUtcMinute(time)];
  return `${date}, ${clock} UTC`;
};
