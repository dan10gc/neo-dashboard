import * as astronomy from "astronomy-engine";

export interface ObserverLocation {
  latitude: number;
  longitude: number;
}

export interface VisibilityWindow {
  start: Date;
  end: Date;
}

export interface AsteroidVisibility {
  asteroidId: string;
  asteroidName: string;
  isVisible: boolean;
  magnitude: number | null;
  altitude: number | null; // degrees above horizon
  azimuth: number | null; // degrees from north (0-360)
  distance: number | null; // AU from Earth
  bestViewingTime: Date | null;
  viewingWindow: VisibilityWindow | null;
}

/**
 * Calculate if an asteroid is visible from observer's location
 *
 * For MVP: This is a simplified calculation based on:
 * 1. Object is above horizon (altitude > 0)
 * 2. Sky is dark (sun is below horizon)
 * 3. Apparent magnitude is calculable
 *
 * Note: This function requires orbital elements from NASA API.
 * For MVP, we'll use a placeholder that estimates visibility based on
 * miss distance and absolute magnitude.
 */
export function calculateAsteroidVisibility(
  asteroidId: string,
  asteroidName: string,
  absoluteMagnitude: number, // H value from NASA API
  missDistanceAu: number, // Distance from Earth in AU
  closeApproachDate: Date,
  observerLocation: ObserverLocation,
  observationDate: Date
): AsteroidVisibility {
  try {
    // Calculate observer location in astronomy-engine format
    const observer = new astronomy.Observer(
      observerLocation.latitude,
      observerLocation.longitude,
      0 // elevation in meters (we'll use 0 for simplicity)
    );

    // Calculate sun position to determine if it's dark
    const sunEquator = astronomy.Equator(astronomy.Body.Sun, observationDate, observer, true, true);
    const sunHorizon = astronomy.Horizon(observationDate, observer, sunEquator.ra, sunEquator.dec);
    const isDark = sunHorizon.altitude < -12; // Astronomical twilight

    // Estimate apparent magnitude using the formula:
    // m = H + 5*log10(d*r) where d = distance to Earth, r = distance to Sun
    // For simplicity, we'll assume r ≈ 1 AU (Earth's distance to Sun)
    const apparentMagnitude =
      absoluteMagnitude + 5 * Math.log10(missDistanceAu * 1.0);

    // For MVP: We don't have precise orbital elements, so we'll make
    // a simplified visibility check based on:
    // 1. Is it dark? (sun below horizon)
    // 2. Is the asteroid bright enough? (mag < 15)
    // 3. Is it close to the close approach date? (within 3 days)

    const daysDiff =
      Math.abs(observationDate.getTime() - closeApproachDate.getTime()) /
      (1000 * 60 * 60 * 24);
    const isNearApproach = daysDiff < 3;

    const isVisible =
      isDark && apparentMagnitude < 15 && isNearApproach && missDistanceAu < 0.1;

    // For MVP, we'll set simplified values
    // TODO: In Phase 2, use actual orbital elements for precise calculations
    const altitude = isVisible ? 45 : null; // Placeholder
    const azimuth = isVisible ? 180 : null; // Placeholder (south)

    // Best viewing time is around midnight local time
    const bestViewingTime = isVisible
      ? new Date(observationDate.setHours(23, 0, 0, 0))
      : null;

    // Viewing window: 9 PM to 2 AM
    const viewingWindow = isVisible
      ? {
          start: new Date(observationDate.setHours(21, 0, 0, 0)),
          end: new Date(observationDate.setHours(26, 0, 0, 0)), // 2 AM next day
        }
      : null;

    return {
      asteroidId,
      asteroidName,
      isVisible,
      magnitude: isVisible ? apparentMagnitude : null,
      altitude,
      azimuth,
      distance: missDistanceAu,
      bestViewingTime,
      viewingWindow,
    };
  } catch (error) {
    console.error(
      `Failed to calculate visibility for ${asteroidName}:`,
      error
    );
    return {
      asteroidId,
      asteroidName,
      isVisible: false,
      magnitude: null,
      altitude: null,
      azimuth: null,
      distance: null,
      bestViewingTime: null,
      viewingWindow: null,
    };
  }
}

/**
 * Calculate visibility for multiple asteroids
 */
export function calculateMultipleAsteroidVisibility(
  asteroids: Array<{
    id: string;
    name: string;
    absoluteMagnitude: number;
    missDistanceAu: number;
    closeApproachDate: Date;
  }>,
  observerLocation: ObserverLocation,
  observationDate: Date
): AsteroidVisibility[] {
  return asteroids.map((asteroid) =>
    calculateAsteroidVisibility(
      asteroid.id,
      asteroid.name,
      asteroid.absoluteMagnitude,
      asteroid.missDistanceAu,
      asteroid.closeApproachDate,
      observerLocation,
      observationDate
    )
  );
}
