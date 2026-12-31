import type { CloseApproaches } from "@neo-monitor/api-contract";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** JPL is checked every hour, so by then at least two checks in a row have failed */
const DELAYED_AFTER_MS = 3 * HOUR_MS;

export interface DataStatus {
  /** The data's age, such as "Updated 40m ago" or "Delayed · updated 4h ago" */
  label: string;
  /**
   * `earlier` when the data is delayed and its week started before today (UTC).
   * The short wait for a new week just after 00:00 UTC is still `current`.
   */
  week: "current" | "earlier" | "ended";
}

/** How long ago something was, e.g. "2m ago" */
const formatAge = (ageMs: number) => {
  if (ageMs < MINUTE_MS) return "just now";
  if (ageMs < HOUR_MS) return `${Math.floor(ageMs / MINUTE_MS)}m ago`;
  if (ageMs < DAY_MS) return `${Math.floor(ageMs / HOUR_MS)}h ago`;
  return `${Math.floor(ageMs / DAY_MS)}d ago`;
};

/** Says how old the saved week is, and whether it's still this week's. */
export const getDataStatus = (
  { start, end, checkedAt }: Pick<CloseApproaches, "start" | "end" | "checkedAt">,
  now: number
): DataStatus => {
  const ageMs = now - Date.parse(checkedAt);
  const isDelayed = ageMs >= DELAYED_AFTER_MS;
  const today = new Date(now).toISOString().slice(0, 10);

  const getWeek = () => {
    if (today > end) return "ended";
    return isDelayed && start !== today ? "earlier" : "current";
  };

  return {
    label: `${isDelayed ? "Delayed · updated" : "Updated"} ${formatAge(ageMs)}`,
    week: getWeek(),
  };
};
