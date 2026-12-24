export type UnitSystem = "metric" | "imperial";

export const METERS_PER_FOOT = 0.3048;
export const METERS_PER_MILE = 1609.344;
const METERS_PER_KM = 1000;
export const KM_PER_MILE = METERS_PER_MILE / METERS_PER_KM;

export const SPEED_UNITS: Record<UnitSystem, string> = {
  metric: "km/s",
  imperial: "mi/s",
};

const SIZE_UNITS = {
  metric: { small: "m", large: "km", smallInMeters: 1, largeInMeters: METERS_PER_KM },
  imperial: {
    small: "ft",
    large: "mi",
    smallInMeters: METERS_PER_FOOT,
    largeInMeters: METERS_PER_MILE,
  },
};

/** Rounded down in m or ft, or with one decimal from 1 km or 1 mile */
export const formatSize = (meters: number, system: UnitSystem): string => {
  const { small, large, smallInMeters, largeInMeters } = SIZE_UNITS[system];

  if (meters < smallInMeters) return `<1 ${small}`;
  if (meters >= largeInMeters) {
    return `${(meters / largeInMeters).toFixed(1)} ${large}`;
  }
  // Always a comma: "4.921 ft", as some languages write it, looks like 5 ft
  const rounded = Math.floor(meters / smallInMeters).toLocaleString("en-US");
  return `${rounded} ${small}`;
};

/** The speed in km/s or mi/s */
export const convertSpeed = (kmPerSecond: number, system: UnitSystem) =>
  system === "metric" ? kmPerSecond : kmPerSecond / KM_PER_MILE;

export const formatSpeed = (kmPerSecond: number, system: UnitSystem) =>
  `${convertSpeed(kmPerSecond, system).toFixed(1)} ${SPEED_UNITS[system]}`;

/** Miss distances are the same in both systems */
export const formatAu = (au: number) => `${au.toFixed(4)} AU`;
