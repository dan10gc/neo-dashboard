/**
 * Types for NASA JPL Small-Body Database API
 * Documentation: https://ssd-api.jpl.nasa.gov/doc/sbdb.html
 */

export interface OrbitalElement {
  label: string;
  value: string;
  units?: string;
  sigma?: string; // Uncertainty
}

export interface OrbitalData {
  // Orbit shape
  eccentricity: OrbitalElement; // e - 0 = circle, closer to 1 = elongated
  semiMajorAxis: OrbitalElement; // a - average distance from Sun (AU)

  // Orbit orientation
  inclination: OrbitalElement; // i - tilt relative to Earth's orbit (degrees)
  longitudeOfAscendingNode?: OrbitalElement; // Omega - where orbit crosses Earth's orbital plane
  argumentOfPerihelion?: OrbitalElement; // w - where closest approach to Sun occurs

  // Distance extremes
  perihelionDistance: OrbitalElement; // q - closest to Sun (AU)
  aphelionDistance: OrbitalElement; // Q - farthest from Sun (AU)

  // Time
  orbitalPeriod: OrbitalElement; // period - time to complete one orbit (days)
  timeOfPerihelion?: OrbitalElement; // tp - when it was last closest to Sun
  meanMotion?: OrbitalElement; // n - average angular speed (deg/day)
  meanAnomaly?: OrbitalElement; // M - position in orbit at epoch

  // Classification
  orbitClass?: {
    name: string; // e.g., "Apollo", "Aten", "Amor"
    description?: string;
  };
}

export interface PhysicalData {
  diameter?: {
    value: string;
    units: string;
    sigma?: string;
  };
  absoluteMagnitude?: OrbitalElement; // H - intrinsic brightness
  rotationPeriod?: OrbitalElement; // hours
  albedo?: OrbitalElement; // reflectivity
  spectralType?: string; // e.g., "C", "S", "M"
}

export interface JPLSBDBResponse {
  object: {
    fullname: string;
    shortname?: string;
    des: string; // designation
    neo: boolean; // is it a Near-Earth Object
    pha: boolean; // is it Potentially Hazardous
    spkid: string; // SPK-ID
  };
  orbit: {
    source: string;
    epoch: OrbitalElement;
    elements: {
      e: OrbitalElement; // eccentricity
      a: OrbitalElement; // semi-major axis
      i: OrbitalElement; // inclination
      q: OrbitalElement; // perihelion distance
      om?: OrbitalElement; // longitude of ascending node (Omega)
      w?: OrbitalElement; // argument of perihelion
      ma?: OrbitalElement; // mean anomaly
      ad?: OrbitalElement; // aphelion distance
      per?: OrbitalElement; // orbital period
      n?: OrbitalElement; // mean motion
      tp?: OrbitalElement; // time of perihelion
    };
    orbit_class?: {
      name: string;
      code: string;
    };
  };
  phys_par?: {
    H?: OrbitalElement; // absolute magnitude
    diameter?: OrbitalElement;
    rot_per?: OrbitalElement; // rotation period
    albedo?: OrbitalElement;
    spec_T?: string; // spectral type
  };
  signature?: {
    source: string;
    version: string;
  };
}

/**
 * Transform JPL SBDB API response to our internal format
 */
export function transformOrbitalData(response: JPLSBDBResponse): OrbitalData {
  const elements = response.orbit.elements;

  return {
    eccentricity: elements.e,
    semiMajorAxis: elements.a,
    inclination: elements.i,
    perihelionDistance: elements.q,
    aphelionDistance: elements.ad || {
      label: 'Q',
      value: 'N/A',
      units: 'au',
    },
    orbitalPeriod: elements.per || {
      label: 'period',
      value: 'N/A',
      units: 'd',
    },
    longitudeOfAscendingNode: elements.om,
    argumentOfPerihelion: elements.w,
    meanAnomaly: elements.ma,
    meanMotion: elements.n,
    timeOfPerihelion: elements.tp,
    orbitClass: response.orbit.orbit_class ? {
      name: response.orbit.orbit_class.name,
      description: getOrbitClassDescription(response.orbit.orbit_class.name),
    } : undefined,
  };
}

/**
 * Get human-readable description for orbit classification
 */
function getOrbitClassDescription(className: string): string {
  const descriptions: Record<string, string> = {
    'Apollo': 'Earth-crossing asteroids with semi-major axis > 1 AU',
    'Aten': 'Earth-crossing asteroids with semi-major axis < 1 AU',
    'Amor': 'Earth-approaching asteroids that orbit outside Earth\'s orbit',
    'Atira': 'Asteroids whose orbits are entirely within Earth\'s orbit',
    'MBA': 'Main Belt Asteroid - orbits between Mars and Jupiter',
    'Centaur': 'Outer solar system objects between Jupiter and Neptune',
    'TNO': 'Trans-Neptunian Object - beyond Neptune\'s orbit',
  };

  return descriptions[className] || className;
}

/**
 * Transform physical parameters
 */
export function transformPhysicalData(response: JPLSBDBResponse): PhysicalData | null {
  if (!response.phys_par) return null;

  const phys = response.phys_par;

  return {
    absoluteMagnitude: phys.H,
    diameter: phys.diameter,
    rotationPeriod: phys.rot_per,
    albedo: phys.albedo,
    spectralType: phys.spec_T,
  };
}
