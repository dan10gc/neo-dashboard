import { useMemo } from "react";

import type { AsteroidTableRow } from "@/lib/transformers/transformers";

import { countByEquipment, getRequiredEquipment } from "../lib/equipment-matcher";
import {
  calculateMultipleAsteroidVisibility,
  type AsteroidVisibility,
  type ObserverLocation,
} from "../lib/visibility-calculator";

export interface VisibleAsteroid {
  id: string;
  name: string;
  magnitude: number;
  isPotentiallyHazardous: boolean;
  altitude: number | null;
  azimuth: number | null;
  distance: number | null;
  bestViewingTime: Date | null;
  equipment: string;
}

export interface VisibilitySummary {
  visibleCount: number;
  peakViewingStart: string;
  peakViewingEnd: string;
  moonPhase: string;
  moonCondition: string;
  telescopeCount: number;
  binocularsCount: number;
  nakedEyeCount: number;
  bestAsteroid?: VisibleAsteroid;
  nextOpportunity?: {
    date: string;
    asteroidName: string;
    time: string;
    equipment: string;
  };
  visibleAsteroids: VisibleAsteroid[];
}

/**
 * Hook to calculate asteroid visibility from observer's location
 */
export function useAsteroidVisibility(
  asteroids: AsteroidTableRow[] | undefined,
  observerLocation: ObserverLocation | null,
  observationDate: Date,
  moonPhase: string,
  moonCondition: string
): VisibilitySummary | null {
  return useMemo(() => {
    if (!observerLocation || !asteroids || asteroids.length === 0) {
      return null;
    }

    try {
      // Calculate visibility for all asteroids
      const visibilityResults = calculateMultipleAsteroidVisibility(
        asteroids.map((asteroid) => ({
          id: asteroid.id,
          name: asteroid.name,
          absoluteMagnitude: 20, // TODO: Get from NASA API (not in current data)
          missDistanceAu: asteroid.miss_distance_au,
          closeApproachDate: new Date(asteroid.close_approach_date),
        })),
        observerLocation,
        observationDate
      );

      // Filter to only visible asteroids
      const visible = visibilityResults.filter((v) => v.isVisible);

      if (visible.length === 0) {
        // No asteroids visible tonight
        // TODO: Calculate next opportunity (Phase 2)
        return {
          visibleCount: 0,
          peakViewingStart: "",
          peakViewingEnd: "",
          moonPhase,
          moonCondition,
          telescopeCount: 0,
          binocularsCount: 0,
          nakedEyeCount: 0,
          visibleAsteroids: [],
        };
      }

      // Convert to VisibleAsteroid format
      const visibleAsteroids: VisibleAsteroid[] = visible.map((v) => {
        const asteroid = asteroids.find((a) => a.id === v.asteroidId);
        const equipment = getRequiredEquipment(v.magnitude || 15);

        return {
          id: v.asteroidId,
          name: v.asteroidName,
          magnitude: v.magnitude || 0,
          isPotentiallyHazardous:
            asteroid?.is_potentially_hazardous_asteroid || false,
          altitude: v.altitude,
          azimuth: v.azimuth,
          distance: v.distance,
          bestViewingTime: v.bestViewingTime,
          equipment: equipment.shortLabel,
        };
      });

      // Sort by magnitude (brighter first)
      visibleAsteroids.sort((a, b) => a.magnitude - b.magnitude);

      // Get best asteroid (brightest)
      const bestAsteroid = visibleAsteroids[0];

      // Count equipment requirements
      const magnitudes = visibleAsteroids.map((a) => a.magnitude);
      const equipmentCounts = countByEquipment(magnitudes);

      // Get peak viewing window (simplified: 9 PM to 11 PM)
      const peakViewingStart = "9:30 PM";
      const peakViewingEnd = "11:00 PM";

      return {
        visibleCount: visibleAsteroids.length,
        peakViewingStart,
        peakViewingEnd,
        moonPhase,
        moonCondition,
        telescopeCount: equipmentCounts.telescopeCount,
        binocularsCount: equipmentCounts.binocularsCount,
        nakedEyeCount: equipmentCounts.nakedEyeCount,
        bestAsteroid,
        visibleAsteroids,
      };
    } catch (error) {
      console.error("Failed to calculate asteroid visibility:", error);
      return null;
    }
  }, [asteroids, observerLocation, observationDate, moonPhase, moonCondition]);
}
