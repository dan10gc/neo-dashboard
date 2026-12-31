import { KM_PER_LD } from "./units.ts";

const MAX_CERTAIN_SHARE_OF_MISS_DISTANCE = 0.1;

/** JPL's 1-sigma uncertainty in km along the path, across it and normal to both */
export type PositionSigma = [number, number, number];

/** The largest 3-sigma uncertainty of any point. `null` when JPL gives none */
export function maxUncertaintyKm(
  sigmas: (PositionSigma | null)[],
): number | null {
  let largest = 0;
  for (const sigma of sigmas) {
    if (sigma === null) return null;
    largest = Math.max(largest, 3 * Math.hypot(...sigma));
  }
  return largest;
}

/** Whether JPL can't place the path precisely. See "Uncertain path" in GLOSSARY.md */
export const isUncertainPath = (
  uncertaintyKm: number | null,
  missDistanceKm: number,
) =>
  uncertaintyKm === null ||
  uncertaintyKm > KM_PER_LD ||
  uncertaintyKm > missDistanceKm * MAX_CERTAIN_SHARE_OF_MISS_DISTANCE;
