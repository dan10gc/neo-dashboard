const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface DataStatus {
  /** The last update worked and the data is under an hour old */
  isLive: boolean;
  /** How old the data is, e.g. "2m ago" */
  age: string;
}

/** How long ago something was, e.g. "2m ago" */
export const formatAge = (ageMs: number) => {
  if (ageMs < MINUTE_MS) return "just now";
  if (ageMs < HOUR_MS) return `${Math.floor(ageMs / MINUTE_MS)}m ago`;
  if (ageMs < DAY_MS) return `${Math.floor(ageMs / HOUR_MS)}h ago`;
  return `${Math.floor(ageMs / DAY_MS)}d ago`;
};

/** Says whether the NASA data on screen is live or delayed, and its age. */
export const getDataStatus = ({
  dataUpdatedAt,
  updateFailed,
  now,
}: {
  /** When the data was fetched (Unix timestamp in ms) */
  dataUpdatedAt: number;
  updateFailed: boolean;
  now: number;
}): DataStatus => {
  const ageMs = now - dataUpdatedAt;
  return { isLive: !updateFailed && ageMs < HOUR_MS, age: formatAge(ageMs) };
};
