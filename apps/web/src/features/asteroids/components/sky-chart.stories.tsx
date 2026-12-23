import type { Meta, StoryObj } from '@storybook/react-vite';

import { SkyChart } from './sky-chart';

const meta = {
  title: 'Features/Asteroids/SkyChart',
  component: SkyChart,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0a0a0f' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof SkyChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Default sky chart showing an asteroid in the eastern sky
 * at 45° altitude (halfway to zenith)
 */
export const Default: Story = {
  args: {
    asteroidRA: 120,
    asteroidDec: 45,
    asteroidName: '433 Eros',
    observerLat: 37.7749, // San Francisco
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Apophis rising in the eastern sky
 * Low altitude observation (just above horizon)
 */
export const Apophis_LowAltitude: Story = {
  args: {
    asteroidRA: 90, // Due East
    asteroidDec: 15, // Low in sky
    asteroidName: '99942 Apophis',
    observerLat: 40.7128, // New York
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Asteroid nearly overhead (high altitude)
 * Best viewing conditions
 */
export const HighAltitude_Overhead: Story = {
  args: {
    asteroidRA: 180,
    asteroidDec: 80, // Almost directly overhead
    asteroidName: '2024 XY',
    observerLat: 51.5074, // London
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Southern sky observation
 * Viewing from Southern Hemisphere
 */
export const SouthernSky: Story = {
  args: {
    asteroidRA: 180, // South
    asteroidDec: 30,
    asteroidName: 'Bennu',
    observerLat: -33.8688, // Sydney
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Western sky (setting)
 * Asteroid moving toward horizon
 */
export const WesternSky_Setting: Story = {
  args: {
    asteroidRA: 270, // Due West
    asteroidDec: 25,
    asteroidName: 'Psyche',
    observerLat: 34.0522, // Los Angeles
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Northern sky observation
 * Circumpolar asteroids for northern observers
 */
export const NorthernSky: Story = {
  args: {
    asteroidRA: 0, // Due North
    asteroidDec: 60,
    asteroidName: '2019 OK',
    observerLat: 64.1466, // Reykjavik (high latitude)
    showConstellations: true,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * Minimal chart without constellation lines
 * Clean view focusing on asteroid position
 */
export const NoConstellations: Story = {
  args: {
    asteroidRA: 135,
    asteroidDec: 40,
    asteroidName: '433 Eros',
    observerLat: 37.7749,
    showConstellations: false,
    showCardinals: true,
    width: 600,
    height: 600,
  },
};

/**
 * No cardinal directions
 * Simplified view
 */
export const NoCardinals: Story = {
  args: {
    asteroidRA: 120,
    asteroidDec: 45,
    asteroidName: 'Apophis',
    observerLat: 37.7749,
    showConstellations: true,
    showCardinals: false,
    width: 600,
    height: 600,
  },
};

/**
 * Minimal chart - no extras
 * Just stars and asteroid
 */
export const Minimal: Story = {
  args: {
    asteroidRA: 120,
    asteroidDec: 45,
    asteroidName: 'Asteroid',
    observerLat: 37.7749,
    showConstellations: false,
    showCardinals: false,
    width: 600,
    height: 600,
  },
};

/**
 * Small chart size
 * Compact view for sidebars
 */
export const SmallSize: Story = {
  args: {
    asteroidRA: 120,
    asteroidDec: 45,
    asteroidName: 'Eros',
    observerLat: 37.7749,
    showConstellations: true,
    showCardinals: true,
    width: 400,
    height: 400,
  },
};

/**
 * Large chart size
 * Full-screen detailed view
 */
export const LargeSize: Story = {
  args: {
    asteroidRA: 120,
    asteroidDec: 45,
    asteroidName: '433 Eros',
    observerLat: 37.7749,
    showConstellations: true,
    showCardinals: true,
    width: 800,
    height: 800,
  },
};

/**
 * Multiple asteroids scenario
 * Demonstrates how chart would look with different positions
 */
export const ComparisonView: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
      <div className="space-y-2">
        <h3 className="text-zinc-300 font-bold text-sm uppercase tracking-wider">
          Tonight 9:00 PM
        </h3>
        <SkyChart
          asteroidRA={90}
          asteroidDec={30}
          asteroidName="433 Eros"
          observerLat={37.7749}
          width={400}
          height={400}
        />
      </div>
      <div className="space-y-2">
        <h3 className="text-zinc-300 font-bold text-sm uppercase tracking-wider">
          Tonight 11:30 PM
        </h3>
        <SkyChart
          asteroidRA={150}
          asteroidDec={50}
          asteroidName="433 Eros"
          observerLat={37.7749}
          width={400}
          height={400}
        />
      </div>
    </div>
  ),
};

/**
 * Interactive example showing different viewing times
 * Demonstrates asteroid movement across the sky
 */
export const AsteroidPath: Story = {
  render: () => (
    <div className="space-y-6 p-6">
      <h2 className="text-zinc-100 font-bold text-lg uppercase tracking-wider">
        Apophis Viewing Window - April 13, 2029
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <h3 className="text-cyan-400 font-bold text-sm uppercase tracking-wider">
            7:00 PM - Rising
          </h3>
          <SkyChart
            asteroidRA={80}
            asteroidDec={15}
            asteroidName="Apophis"
            observerLat={37.7749}
            width={350}
            height={350}
          />
        </div>
        <div className="space-y-2">
          <h3 className="text-cyan-400 font-bold text-sm uppercase tracking-wider">
            9:30 PM - Peak
          </h3>
          <SkyChart
            asteroidRA={120}
            asteroidDec={55}
            asteroidName="Apophis"
            observerLat={37.7749}
            width={350}
            height={350}
          />
        </div>
        <div className="space-y-2">
          <h3 className="text-cyan-400 font-bold text-sm uppercase tracking-wider">
            12:00 AM - Setting
          </h3>
          <SkyChart
            asteroidRA={250}
            asteroidDec={20}
            asteroidName="Apophis"
            observerLat={37.7749}
            width={350}
            height={350}
          />
        </div>
      </div>
    </div>
  ),
};
