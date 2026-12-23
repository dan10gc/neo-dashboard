import type { Meta, StoryObj } from '@storybook/react-vite';

import type { OrbitalData } from '../types/orbital-data';

import { OrbitalDataSection } from './orbital-data-section';

const meta = {
  title: 'Features/Asteroids/OrbitalDataSection',
  component: OrbitalDataSection,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#09090b' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof OrbitalDataSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// Mock orbital data for Eros (433)
const erosOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.223' },
  semiMajorAxis: { label: 'a', value: '1.458', units: 'au' },
  inclination: { label: 'i', value: '10.83', units: 'deg' },
  perihelionDistance: { label: 'q', value: '1.133', units: 'au' },
  aphelionDistance: { label: 'Q', value: '1.783', units: 'au' },
  orbitalPeriod: { label: 'period', value: '643.1', units: 'd' },
  longitudeOfAscendingNode: { label: 'Ω', value: '304.3', units: 'deg' },
  argumentOfPerihelion: { label: 'ω', value: '178.8', units: 'deg' },
  meanAnomaly: { label: 'M', value: '320.2', units: 'deg' },
  meanMotion: { label: 'n', value: '0.5598', units: 'deg/d' },
  orbitClass: {
    name: 'Apollo',
    description: 'Earth-crossing asteroids with semi-major axis > 1 AU',
  },
};

// Mock orbital data for Apophis (99942) - PHA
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

// Mock data for Amor-type asteroid
const amorOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.435' },
  semiMajorAxis: { label: 'a', value: '1.919', units: 'au' },
  inclination: { label: 'i', value: '11.35', units: 'deg' },
  perihelionDistance: { label: 'q', value: '1.084', units: 'au' },
  aphelionDistance: { label: 'Q', value: '2.754', units: 'au' },
  orbitalPeriod: { label: 'period', value: '971', units: 'd' },
  orbitClass: {
    name: 'Amor',
    description: "Earth-approaching asteroids that orbit outside Earth's orbit",
  },
};

// Minimal data (missing advanced parameters)
const minimalOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.156' },
  semiMajorAxis: { label: 'a', value: '1.245', units: 'au' },
  inclination: { label: 'i', value: '5.2', units: 'deg' },
  perihelionDistance: { label: 'q', value: '1.051', units: 'au' },
  aphelionDistance: { label: 'Q', value: '1.439', units: 'au' },
  orbitalPeriod: { label: 'period', value: '507', units: 'd' },
  // No advanced parameters
};

/**
 * Apollo-class asteroid (Eros)
 * Shows complete orbital data with all parameters
 */
export const Apollo_Complete: Story = {
  args: {
    data: erosOrbitalData,
    isLoading: false,
    error: null,
  },
};

/**
 * Aten-class asteroid (Apophis)
 * Potentially hazardous asteroid with orbit inside Earth's
 */
export const Aten_Apophis: Story = {
  args: {
    data: apophisOrbitalData,
    isLoading: false,
    error: null,
  },
};

/**
 * Amor-class asteroid
 * Shows asteroid that approaches but doesn't cross Earth's orbit
 */
export const Amor_Type: Story = {
  args: {
    data: amorOrbitalData,
    isLoading: false,
    error: null,
  },
};

/**
 * Minimal orbital data
 * Shows component with only basic parameters (no advanced elements)
 */
export const MinimalData: Story = {
  args: {
    data: minimalOrbitalData,
    isLoading: false,
    error: null,
  },
};

/**
 * Loading state
 * Shows skeleton loading animation
 */
export const Loading: Story = {
  args: {
    data: erosOrbitalData,
    isLoading: true,
    error: null,
  },
};

/**
 * Error state
 * Shows error message when data fetch fails
 */
export const FetchError: Story = {
  args: {
    data: erosOrbitalData,
    isLoading: false,
    error: { message: 'Failed to fetch orbital data from NASA JPL API' } as Error,
  },
};

/**
 * Network timeout error
 * Shows specific error message
 */
export const NetworkTimeoutError: Story = {
  args: {
    data: erosOrbitalData,
    isLoading: false,
    error: { message: 'Network timeout - please check your connection' } as Error,
  },
};

/**
 * Very circular orbit
 * Low eccentricity (almost perfect circle)
 */
export const CircularOrbit: Story = {
  args: {
    data: {
      eccentricity: { label: 'e', value: '0.047' },
      semiMajorAxis: { label: 'a', value: '2.363', units: 'au' },
      inclination: { label: 'i', value: '6.94', units: 'deg' },
      perihelionDistance: { label: 'q', value: '2.252', units: 'au' },
      aphelionDistance: { label: 'Q', value: '2.474', units: 'au' },
      orbitalPeriod: { label: 'period', value: '1326', units: 'd' },
      orbitClass: {
        name: 'MBA',
        description: 'Main Belt Asteroid - orbits between Mars and Jupiter',
      },
    },
    isLoading: false,
    error: null,
  },
};

/**
 * Highly elliptical orbit
 * High eccentricity (very elongated)
 */
export const EllipticalOrbit: Story = {
  args: {
    data: {
      eccentricity: { label: 'e', value: '0.782' },
      semiMajorAxis: { label: 'a', value: '2.659', units: 'au' },
      inclination: { label: 'i', value: '23.1', units: 'deg' },
      perihelionDistance: { label: 'q', value: '0.580', units: 'au' },
      aphelionDistance: { label: 'Q', value: '4.738', units: 'au' },
      orbitalPeriod: { label: 'period', value: '1584', units: 'd' },
      longitudeOfAscendingNode: { label: 'Ω', value: '15.7', units: 'deg' },
      argumentOfPerihelion: { label: 'ω', value: '88.3', units: 'deg' },
      orbitClass: {
        name: 'Apollo',
        description: 'Earth-crossing asteroids with semi-major axis > 1 AU',
      },
    },
    isLoading: false,
    error: null,
  },
};

/**
 * Long orbital period
 * Shows period formatting for years
 */
export const LongPeriod: Story = {
  args: {
    data: {
      eccentricity: { label: 'e', value: '0.089' },
      semiMajorAxis: { label: 'a', value: '3.142', units: 'au' },
      inclination: { label: 'i', value: '15.2', units: 'deg' },
      perihelionDistance: { label: 'q', value: '2.862', units: 'au' },
      aphelionDistance: { label: 'Q', value: '3.422', units: 'au' },
      orbitalPeriod: { label: 'period', value: '2034', units: 'd' }, // ~5.6 years
    },
    isLoading: false,
    error: null,
  },
};
