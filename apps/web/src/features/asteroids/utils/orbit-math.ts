/**
 * Orbital mechanics calculations for visualizing asteroid orbits
 * Based on Keplerian orbital elements
 */

import type { OrbitalData } from '../types/orbital-data';

export interface OrbitPoint {
  x: number;
  y: number;
  z: number;
}

export interface OrbitPath {
  points: OrbitPoint[];
  perihelion: OrbitPoint;
  aphelion: OrbitPoint;
}

/**
 * Calculate orbit path from orbital elements
 * Returns points along the elliptical orbit
 */
export function calculateOrbitPath(
  orbitalData: OrbitalData,
  numPoints: number = 100
): OrbitPath {
  // Parse orbital elements
  const a = parseFloat(orbitalData.semiMajorAxis.value); // Semi-major axis (AU)
  const e = parseFloat(orbitalData.eccentricity.value); // Eccentricity
  const i = parseFloat(orbitalData.inclination.value) * (Math.PI / 180); // Inclination (radians)

  // Get angles (default to 0 if not provided)
  const omega = orbitalData.longitudeOfAscendingNode
    ? parseFloat(orbitalData.longitudeOfAscendingNode.value) * (Math.PI / 180)
    : 0; // Longitude of ascending node
  const w = orbitalData.argumentOfPerihelion
    ? parseFloat(orbitalData.argumentOfPerihelion.value) * (Math.PI / 180)
    : 0; // Argument of perihelion

  const points: OrbitPoint[] = [];
  let perihelion: OrbitPoint = { x: 0, y: 0, z: 0 };
  let aphelion: OrbitPoint = { x: 0, y: 0, z: 0 };

  // Calculate points along the orbit
  for (let j = 0; j <= numPoints; j++) {
    const theta = (j / numPoints) * 2 * Math.PI; // True anomaly

    // Distance from Sun (polar equation of ellipse)
    const r = (a * (1 - e * e)) / (1 + e * Math.cos(theta));

    // Position in orbital plane
    const xOrbit = r * Math.cos(theta);
    const yOrbit = r * Math.sin(theta);

    // Rotate to 3D space using orbital elements
    const point = rotateOrbit(xOrbit, yOrbit, omega, i, w);
    points.push(point);

    // Track perihelion (closest) and aphelion (farthest)
    if (j === 0) {
      perihelion = point;
    }
    if (j === Math.floor(numPoints / 2)) {
      aphelion = point;
    }
  }

  return { points, perihelion, aphelion };
}

/**
 * Rotate orbit from orbital plane to 3D space
 */
function rotateOrbit(
  xOrbit: number,
  yOrbit: number,
  omega: number,
  i: number,
  w: number
): OrbitPoint {
  // Apply argument of perihelion rotation
  const x1 = xOrbit * Math.cos(w) - yOrbit * Math.sin(w);
  const y1 = xOrbit * Math.sin(w) + yOrbit * Math.cos(w);

  // Apply inclination
  const x2 = x1;
  const y2 = y1 * Math.cos(i);
  const z2 = y1 * Math.sin(i);

  // Apply longitude of ascending node
  const x = x2 * Math.cos(omega) - y2 * Math.sin(omega);
  const y = x2 * Math.sin(omega) + y2 * Math.cos(omega);
  const z = z2;

  return { x, y, z };
}

/**
 * Calculate Earth's orbit (circular approximation)
 */
export function calculateEarthOrbit(numPoints: number = 100): OrbitPoint[] {
  const points: OrbitPoint[] = [];
  const radius = 1.0; // 1 AU

  for (let i = 0; i <= numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    points.push({
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      z: 0, // Earth's orbit is the reference plane
    });
  }

  return points;
}

/**
 * Calculate current position of asteroid in orbit
 * Based on mean anomaly at epoch
 */
export function calculateCurrentPosition(
  orbitalData: OrbitalData
): OrbitPoint | null {
  if (!orbitalData.meanAnomaly) {
    return null;
  }

  const a = parseFloat(orbitalData.semiMajorAxis.value);
  const e = parseFloat(orbitalData.eccentricity.value);
  const i = parseFloat(orbitalData.inclination.value) * (Math.PI / 180);
  const M = parseFloat(orbitalData.meanAnomaly.value) * (Math.PI / 180); // Mean anomaly

  const omega = orbitalData.longitudeOfAscendingNode
    ? parseFloat(orbitalData.longitudeOfAscendingNode.value) * (Math.PI / 180)
    : 0;
  const w = orbitalData.argumentOfPerihelion
    ? parseFloat(orbitalData.argumentOfPerihelion.value) * (Math.PI / 180)
    : 0;

  // Solve Kepler's equation for Eccentric Anomaly (E)
  // M = E - e*sin(E)
  // Using Newton-Raphson method
  let E = M; // Initial guess
  for (let iter = 0; iter < 10; iter++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }

  // Calculate true anomaly from eccentric anomaly
  const theta =
    2 *
    Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2)
    );

  // Distance from Sun
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(theta));

  // Position in orbital plane
  const xOrbit = r * Math.cos(theta);
  const yOrbit = r * Math.sin(theta);

  // Rotate to 3D space
  return rotateOrbit(xOrbit, yOrbit, omega, i, w);
}

/**
 * Get color based on orbit classification
 */
export function getOrbitColor(orbitClass?: string): string {
  const colors: Record<string, string> = {
    Apollo: '#3b82f6', // Blue
    Aten: '#eab308', // Yellow
    Amor: '#10b981', // Green
    Atira: '#f97316', // Orange
    MBA: '#6366f1', // Indigo
    Centaur: '#8b5cf6', // Purple
    TNO: '#ec4899', // Pink
  };

  return orbitClass ? colors[orbitClass] || '#64748b' : '#64748b'; // Default gray
}

/**
 * Get optimal camera distance based on orbit size
 */
export function getOptimalCameraDistance(orbitalData: OrbitalData): number {
  const a = parseFloat(orbitalData.semiMajorAxis.value);
  const e = parseFloat(orbitalData.eccentricity.value);

  // Aphelion distance (farthest point)
  const aphelion = a * (1 + e);

  // Camera should see entire orbit with some padding
  return Math.max(aphelion * 2.5, 3); // Minimum distance of 3 AU
}
