import type { VisibleAsteroid } from "../hooks/useAsteroidVisibility";

/** Sample data for the Sky Watch stories */
export const LOS_ANGELES = { latitude: 34.0522, longitude: -118.2437 };

export const VISIBLE_ASTEROIDS: VisibleAsteroid[] = [
  {
    id: "1",
    name: "(2024 EF3)",
    magnitude: 9.8,
    isPotentiallyHazardous: false,
    altitude: 55,
    azimuth: 270,
    distance: 0.0234,
    bestViewingTime: new Date("2026-12-21T20:30:00"),
    equipment: "BINOCULARS",
  },
  {
    id: "2",
    name: "(2024 AB1)",
    magnitude: 11.2,
    isPotentiallyHazardous: true,
    altitude: 42,
    azimuth: 180,
    distance: 0.0523,
    bestViewingTime: new Date("2026-12-21T21:42:00"),
    equipment: "TELESCOPE",
  },
  {
    id: "3",
    name: "(2024 CD2)",
    magnitude: 12.8,
    isPotentiallyHazardous: false,
    altitude: 38,
    azimuth: 135,
    distance: 0.0891,
    bestViewingTime: new Date("2026-12-21T22:15:00"),
    equipment: "TELESCOPE",
  },
];
