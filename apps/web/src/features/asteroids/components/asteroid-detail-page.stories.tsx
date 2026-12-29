import type { Meta, StoryObj } from '@storybook/react-vite';

import type { OrbitalData } from '../types/orbital-data';

import { AsteroidDetailPage } from './asteroid-detail-page';

// Mock orbital data for stories
const apophisOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.191' },
  semiMajorAxis: { label: 'a', value: '0.922', units: 'au' },
  inclination: { label: 'i', value: '3.33', units: 'deg' },
  perihelionDistance: { label: 'q', value: '0.746', units: 'au' },
  aphelionDistance: { label: 'Q', value: '1.099', units: 'au' },
  orbitalPeriod: { label: 'period', value: '323.6', units: 'd' },
  longitudeOfAscendingNode: { label: 'Ω', value: '204.4', units: 'deg' },
  argumentOfPerihelion: { label: 'ω', value: '126.4', units: 'deg' },
  meanAnomaly: { label: 'M', value: '245.8', units: 'deg' },
  meanMotion: { label: 'n', value: '1.112', units: 'deg/d' },
  orbitClass: {
    name: 'Aten',
    description: "Earth-crossing asteroids with semi-major axis < 1 AU",
  },
};

const erosOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.223' },
  semiMajorAxis: { label: 'a', value: '1.458', units: 'au' },
  inclination: { label: 'i', value: '10.83', units: 'deg' },
  perihelionDistance: { label: 'q', value: '1.133', units: 'au' },
  aphelionDistance: { label: 'Q', value: '1.783', units: 'au' },
  orbitalPeriod: { label: 'period', value: '643.1', units: 'd' },
  orbitClass: {
    name: 'Apollo',
    description: 'Earth-crossing asteroids with semi-major axis > 1 AU',
  },
};

const meta = {
  title: 'Features/Asteroids/AsteroidDetailPage',
  component: AsteroidDetailPage,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#09090b' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof AsteroidDetailPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Apophis - Famous potentially hazardous asteroid
 * Demonstrates detail page for a legendary PHA with close approach
 * Includes complete orbital data with Aten classification
 */
export const Apophis_PHA: Story = {
  args: {
    asteroid: {
      id: '99942',
      name: 'Apophis',
      designation: '99942 Apophis (2004 MN4)',
      isPotentiallyHazardous: true,
      diameter: 370,
      velocity: 110664, // 30.74 km/s in km/h
      missDistanceKm: 31600,
      missDistanceAu: 0.000211,
      closeApproachDate: '2029-04-13',
      absoluteMagnitude: 19.7,
    },
    orbitalData: apophisOrbitalData,
    orbitalDataLoading: false,
    orbitalDataError: null,
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Bennu - Target of OSIRIS-REx mission
 * Large PHA with epic status
 * Shows orbital data with Apollo classification
 */
export const Bennu_Large: Story = {
  args: {
    asteroid: {
      id: '101955',
      name: 'Bennu',
      designation: '101955 Bennu (1999 RQ36)',
      isPotentiallyHazardous: true,
      diameter: 492,
      velocity: 99864, // 27.74 km/s
      missDistanceKm: 2880000, // ~7.5 LD
      missDistanceAu: 0.0192,
      closeApproachDate: '2135-09-25',
      absoluteMagnitude: 20.9,
    },
    orbitalData: erosOrbitalData, // Using Apollo-class data
    orbitalDataLoading: false,
    orbitalDataError: null,
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Safe asteroid - Non-hazardous close approach
 * Shows green status badge
 */
export const SafeAsteroid: Story = {
  args: {
    asteroid: {
      id: '2024AB',
      name: '2024 AB',
      designation: '2024 AB',
      isPotentiallyHazardous: false,
      diameter: 75,
      velocity: 72360, // 20.1 km/s
      missDistanceKm: 5760000, // ~15 LD
      missDistanceAu: 0.0385,
      closeApproachDate: '2025-01-15',
      absoluteMagnitude: 24.8,
    },
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Small asteroid - House-sized NEO
 * Typical small close approach
 */
export const SmallAsteroid: Story = {
  args: {
    asteroid: {
      id: '2024ZX',
      name: '2024 ZX',
      designation: '2024 ZX',
      isPotentiallyHazardous: false,
      diameter: 25,
      velocity: 65520, // 18.2 km/s
      missDistanceKm: 37500000, // 0.25 AU
      missDistanceAu: 0.25,
      closeApproachDate: '2025-11-10',
      absoluteMagnitude: 26.5,
    },
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Very close approach - Inside lunar distance
 * Shows extremely close miss distance
 */
export const VeryCloseApproach: Story = {
  args: {
    asteroid: {
      id: '2019OK',
      name: '2019 OK',
      designation: '2019 OK',
      isPotentiallyHazardous: false,
      diameter: 100,
      velocity: 88200, // 24.5 km/s
      missDistanceKm: 72368,
      missDistanceAu: 0.000484,
      closeApproachDate: '2019-07-25',
      absoluteMagnitude: 23.9,
    },
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Distant approach - Far from Earth
 * Shows typical distant NEO
 */
export const DistantApproach: Story = {
  args: {
    asteroid: {
      id: '16',
      name: 'Psyche',
      designation: '16 Psyche',
      isPotentiallyHazardous: false,
      diameter: 226000, // 226 km in meters
      velocity: 81000, // 22.5 km/s
      missDistanceKm: 419040000, // 2.8 AU
      missDistanceAu: 2.8,
      closeApproachDate: '2025-12-15',
      absoluteMagnitude: 5.9,
    },
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Without back button
 * Shows page without navigation
 */
export const WithoutBackButton: Story = {
  args: {
    asteroid: {
      id: '99942',
      name: 'Apophis',
      designation: '99942 Apophis (2004 MN4)',
      isPotentiallyHazardous: true,
      diameter: 370,
      velocity: 110664,
      missDistanceKm: 31600,
      missDistanceAu: 0.000211,
      closeApproachDate: '2029-04-13',
      absoluteMagnitude: 19.7,
    },
    // No onBack prop
  },
};

/**
 * Without absolute magnitude
 * Shows page when magnitude data is missing
 */
export const WithoutAbsoluteMagnitude: Story = {
  args: {
    asteroid: {
      id: '2024NEW',
      name: '2024 NEW',
      designation: '2024 NEW',
      isPotentiallyHazardous: false,
      diameter: 50,
      velocity: 70000,
      missDistanceKm: 1000000,
      missDistanceAu: 0.0067,
      closeApproachDate: '2025-03-20',
      // No absoluteMagnitude
    },
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Orbital data loading state
 * Shows skeleton loader while fetching orbital data
 */
export const OrbitalDataLoading: Story = {
  args: {
    asteroid: {
      id: '99942',
      name: 'Apophis',
      designation: '99942 Apophis (2004 MN4)',
      isPotentiallyHazardous: true,
      diameter: 370,
      velocity: 110664,
      missDistanceKm: 31600,
      missDistanceAu: 0.000211,
      closeApproachDate: '2029-04-13',
      absoluteMagnitude: 19.7,
    },
    orbitalDataLoading: true,
    orbitalDataError: null,
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Orbital data error state
 * Shows error message when API fetch fails
 */
export const OrbitalDataError: Story = {
  args: {
    asteroid: {
      id: '99942',
      name: 'Apophis',
      designation: '99942 Apophis (2004 MN4)',
      isPotentiallyHazardous: true,
      diameter: 370,
      velocity: 110664,
      missDistanceKm: 31600,
      missDistanceAu: 0.000211,
      closeApproachDate: '2029-04-13',
      absoluteMagnitude: 19.7,
    },
    orbitalDataLoading: false,
    orbitalDataError: { message: 'Failed to fetch orbital data from NASA JPL API' } as Error,
    onBack: () => alert('Back to dashboard clicked'),
  },
};

/**
 * Without orbital data
 * Shows page when orbital data is not provided
 */
export const WithoutOrbitalData: Story = {
  args: {
    asteroid: {
      id: '2024AB',
      name: '2024 AB',
      designation: '2024 AB',
      isPotentiallyHazardous: false,
      diameter: 75,
      velocity: 72360,
      missDistanceKm: 5760000,
      missDistanceAu: 0.0385,
      closeApproachDate: '2025-01-15',
      absoluteMagnitude: 24.8,
    },
    // No orbital data props
    onBack: () => alert('Back to dashboard clicked'),
  },
};
