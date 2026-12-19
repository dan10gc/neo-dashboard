// Minimal types for the parts of `suncalc` this feature uses.
// The package ships no types of its own.
declare module "suncalc" {
  export interface MoonIllumination {
    /** Illuminated fraction of the moon, 0 (new) to 1 (full). */
    fraction: number;
    /** Phase angle, 0 to 1: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
    phase: number;
    /** Midpoint angle of the illuminated limb, in radians. */
    angle: number;
  }

  export interface MoonPosition {
    /** Altitude above the horizon, in radians. */
    altitude: number;
    /** Azimuth, in radians. */
    azimuth: number;
    /** Distance to the moon, in kilometres. */
    distance: number;
    /** Parallactic angle, in radians. */
    parallacticAngle: number;
  }

  export function getMoonIllumination(date: Date): MoonIllumination;
  export function getMoonPosition(
    date: Date,
    latitude: number,
    longitude: number
  ): MoonPosition;
}
