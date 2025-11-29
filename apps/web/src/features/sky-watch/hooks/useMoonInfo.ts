import { useMemo } from "react";
import { getMoonIllumination, getMoonPosition } from "suncalc";

export interface MoonInfo {
  phase: string; // e.g., "Waxing Gibbous", "Full Moon"
  illumination: number; // 0-1 (fraction)
  illuminationPercent: number; // 0-100 (percentage)
  condition: string; // e.g., "Excellent", "Good", "Moderate", "Poor"
  altitude: number; // Moon altitude in radians
  isAboveHorizon: boolean;
}

/**
 * Get moon phase name from illumination fraction
 */
function getMoonPhaseName(illumination: number, phase: number): string {
  // phase is a number from 0 to 1:
  // 0 = new moon
  // 0.25 = first quarter
  // 0.5 = full moon
  // 0.75 = last quarter

  if (phase < 0.0625 || phase >= 0.9375) {
    return "New Moon";
  } else if (phase < 0.1875) {
    return "Waxing Crescent";
  } else if (phase < 0.3125) {
    return "First Quarter";
  } else if (phase < 0.4375) {
    return "Waxing Gibbous";
  } else if (phase < 0.5625) {
    return "Full Moon";
  } else if (phase < 0.6875) {
    return "Waning Gibbous";
  } else if (phase < 0.8125) {
    return "Last Quarter";
  } else {
    return "Waning Crescent";
  }
}

/**
 * Get observing condition based on moon illumination and position
 */
function getObservingCondition(
  illuminationPercent: number,
  isAboveHorizon: boolean
): string {
  // Moon below horizon = excellent
  if (!isAboveHorizon) {
    return "EXCELLENT";
  }

  // Moon above horizon - depends on brightness
  if (illuminationPercent < 25) {
    return "GOOD";
  } else if (illuminationPercent < 50) {
    return "MODERATE";
  } else if (illuminationPercent < 75) {
    return "POOR";
  } else {
    return "VERY POOR";
  }
}

/**
 * Hook to get moon information for a given date and observer location
 */
export function useMoonInfo(
  date: Date,
  location: { latitude: number; longitude: number } | null
): MoonInfo | null {
  return useMemo(() => {
    if (!location) {
      return null;
    }

    try {
      // Get moon illumination
      const illumination = getMoonIllumination(date);
      const illuminationPercent = Math.round(illumination.fraction * 100);

      // Get moon position
      const position = getMoonPosition(date, location.latitude, location.longitude);
      const isAboveHorizon = position.altitude > 0;

      // Get phase name
      const phaseName = getMoonPhaseName(illumination.fraction, illumination.phase);

      // Get observing condition
      const condition = getObservingCondition(illuminationPercent, isAboveHorizon);

      return {
        phase: phaseName,
        illumination: illumination.fraction,
        illuminationPercent,
        condition,
        altitude: position.altitude,
        isAboveHorizon,
      };
    } catch (error) {
      console.error("Failed to calculate moon info:", error);
      return null;
    }
  }, [date, location]);
}
