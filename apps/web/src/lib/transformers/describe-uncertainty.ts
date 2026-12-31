import type { Pass } from "@neo-monitor/api-contract";

import { LUNAR_DISTANCE_AU } from "@/lib/units";

/** JPL writes "D_HH:MM", "HH:MM" or "< 00:01" */
const SIGMA_FORMAT = /^(?:(\d+)_)?(\d+):(\d+)$/;

/** How far off the closest time could be, e.g. "± 8 min" or "± 3 d 23 h" */
export const describeTimeUncertainty = (sigma: Pass["closestAtSigma"]) => {
  if (sigma === null) return "Uncertainty unknown";
  if (sigma === "< 00:01") return "± less than 1 min";

  const match = SIGMA_FORMAT.exec(sigma);
  if (!match) return `± ${sigma}`;
  const [days, hours, minutes] = match.slice(1).map((part) => Number(part ?? 0));

  // From a day, whole hours are enough. Rounded up, or it would promise more
  // than JPL does
  const totalMinutes = (days * 24 + hours) * 60 + minutes;
  const shownMinutes =
    days > 0 ? Math.ceil(totalMinutes / 60) * 60 : totalMinutes;
  const parts = [
    { value: Math.floor(shownMinutes / 1440), unit: "d" },
    { value: Math.floor(shownMinutes / 60) % 24, unit: "h" },
    { value: shownMinutes % 60, unit: "min" },
  ]
    .filter(({ value }) => value > 0)
    .map(({ value, unit }) => `${value} ${unit}`);
  return `± ${parts.join(" ") || "less than 1 min"}`;
};

/** The range the miss distance is probably in, e.g. "Probably 7.9–23.9 LD" */
export const describeDistanceUncertainty = ({
  min,
  max,
}: Pass["missDistanceAu"]) => {
  const [from, to] = [min, max].map((au) => (au / LUNAR_DISTANCE_AU).toFixed(1));
  return from === to ? "± less than 0.1 LD" : `Probably ${from}–${to} LD`;
};
