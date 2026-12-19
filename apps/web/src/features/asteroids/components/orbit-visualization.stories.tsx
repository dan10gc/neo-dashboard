import type { Meta, StoryObj } from '@storybook/react-vite';

import type { OrbitalData } from '../types/orbital-data';

import { OrbitVisualization } from './orbit-visualization';

const meta = {
  title: 'Features/Asteroids/OrbitVisualization',
  component: OrbitVisualization,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#09090b' },
      ],
    },
  },
} satisfies Meta<typeof OrbitVisualization>;

export default meta;
type Story = StoryObj<typeof meta>;

// Eros - Apollo-class NEO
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
  orbitClass: {
    name: 'Apollo',
    description: 'Earth-crossing asteroids with semi-major axis > 1 AU',
  },
};

// Apophis - Aten-class PHA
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
  orbitClass: {
    name: 'Aten',
    description: "Earth-crossing asteroids with semi-major axis < 1 AU",
  },
};

// Amor-type asteroid
const amorOrbitalData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.435' },
  semiMajorAxis: { label: 'a', value: '1.919', units: 'au' },
  inclination: { label: 'i', value: '11.35', units: 'deg' },
  perihelionDistance: { label: 'q', value: '1.084', units: 'au' },
  aphelionDistance: { label: 'Q', value: '2.754', units: 'au' },
  orbitalPeriod: { label: 'period', value: '971', units: 'd' },
  longitudeOfAscendingNode: { label: 'Ω', value: '45.2', units: 'deg' },
  argumentOfPerihelion: { label: 'ω', value: '88.3', units: 'deg' },
  meanAnomaly: { label: 'M', value: '180.5', units: 'deg' },
  orbitClass: {
    name: 'Amor',
    description: "Earth-approaching asteroids that orbit outside Earth's orbit",
  },
};

// Circular orbit (low eccentricity)
const circularOrbitData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.047' },
  semiMajorAxis: { label: 'a', value: '2.363', units: 'au' },
  inclination: { label: 'i', value: '6.94', units: 'deg' },
  perihelionDistance: { label: 'q', value: '2.252', units: 'au' },
  aphelionDistance: { label: 'Q', value: '2.474', units: 'au' },
  orbitalPeriod: { label: 'period', value: '1326', units: 'd' },
  longitudeOfAscendingNode: { label: 'Ω', value: '120.5', units: 'deg' },
  argumentOfPerihelion: { label: 'ω', value: '30.2', units: 'deg' },
  meanAnomaly: { label: 'M', value: '90.0', units: 'deg' },
  orbitClass: {
    name: 'MBA',
    description: 'Main Belt Asteroid - orbits between Mars and Jupiter',
  },
};

// Highly elliptical orbit
const ellipticalOrbitData: OrbitalData = {
  eccentricity: { label: 'e', value: '0.782' },
  semiMajorAxis: { label: 'a', value: '2.659', units: 'au' },
  inclination: { label: 'i', value: '23.1', units: 'deg' },
  perihelionDistance: { label: 'q', value: '0.580', units: 'au' },
  aphelionDistance: { label: 'Q', value: '4.738', units: 'au' },
  orbitalPeriod: { label: 'period', value: '1584', units: 'd' },
  longitudeOfAscendingNode: { label: 'Ω', value: '15.7', units: 'deg' },
  argumentOfPerihelion: { label: 'ω', value: '88.3', units: 'deg' },
  meanAnomaly: { label: 'M', value: '45.0', units: 'deg' },
  orbitClass: {
    name: 'Apollo',
    description: 'Earth-crossing asteroids with semi-major axis > 1 AU',
  },
};

/**
 * Apollo-class orbit (Eros)
 * Earth-crossing asteroid with complete orbital data
 */
export const Apollo_Eros: Story = {
  args: {
    orbitalData: erosOrbitalData,
    showLabels: true,
    showCurrentPosition: true,
  },
};

/**
 * Aten-class orbit (Apophis)
 * PHA that orbits mostly inside Earth's orbit
 */
export const Aten_Apophis: Story = {
  args: {
    orbitalData: apophisOrbitalData,
    showLabels: true,
    showCurrentPosition: true,
  },
};

/**
 * Amor-class orbit
 * Approaches Earth but doesn't cross its orbit
 */
export const Amor_Type: Story = {
  args: {
    orbitalData: amorOrbitalData,
    showLabels: true,
    showCurrentPosition: true,
  },
};

/**
 * Circular orbit
 * Main Belt Asteroid with low eccentricity
 */
export const CircularOrbit: Story = {
  args: {
    orbitalData: circularOrbitData,
    showLabels: true,
    showCurrentPosition: true,
  },
};

/**
 * Highly elliptical orbit
 * Demonstrates extreme eccentricity (0.782)
 */
export const EllipticalOrbit: Story = {
  args: {
    orbitalData: ellipticalOrbitData,
    showLabels: true,
    showCurrentPosition: true,
  },
};

/**
 * Without labels
 * Clean visualization without text overlays
 */
export const WithoutLabels: Story = {
  args: {
    orbitalData: erosOrbitalData,
    showLabels: false,
    showCurrentPosition: true,
  },
};

/**
 * Without current position
 * Shows only the orbit path and markers
 */
export const WithoutCurrentPosition: Story = {
  args: {
    orbitalData: erosOrbitalData,
    showLabels: true,
    showCurrentPosition: false,
  },
};

/**
 * Minimal view
 * Just the orbit paths, no markers or labels
 */
export const MinimalView: Story = {
  args: {
    orbitalData: apophisOrbitalData,
    showLabels: false,
    showCurrentPosition: false,
  },
};
