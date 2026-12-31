import type { Pass } from "@neo-monitor/api-contract";

import { LUNAR_DISTANCE_AU } from "@/lib/units";

/** JPL writes "D_HH:MM", "HH:MM" or "< 00:01" */
const SIGMA_FORMAT = /^(?:(\d+)_)?(\d+):(\d+)$/;

/** How far off the closest time could be, e.g. "± 8 min" or "± 3 d 22 h" */
export const describeTimeUncertainty = (sigma: Pass["closestAtSigma"]) => {
  if (sigma === null) return "Uncertainty unknown";
  if (sigma === "< 00:01") return "± less than 1 min";

  const match = SIGMA_FORMAT.exec(sigma);
  if (!match) return `± ${sigma}`;
  const [days, hours, minutes] = match.slice(1).map((part) => Number(part ?? 0));

  const parts = [
    days > 0 && `${days} d`,
    hours > 0 && `${hours} h`,
    // Too small to matter next to days
    minutes > 0 && days === 0 && `${minutes} min`,
  ].filter(Boolean);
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
