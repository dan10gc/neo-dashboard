import type { Meta, StoryObj } from '@storybook/react-vite';
import { Telescope } from 'lucide-react';
import { useState } from 'react';

import { SkyWatchDrawer } from './sky-watch-drawer';
import type { ObservableAsteroid } from './sky-watch-drawer';

const meta = {
  title: 'Features/Asteroids/SkyWatchDrawer',
  component: SkyWatchDrawer,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0a0a0f' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof SkyWatchDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

// Sample observable asteroids data
const sampleAsteroids: ObservableAsteroid[] = [
  {
    id: '433',
    name: '433 Eros',
    designation: '433 Eros',
    rarity: 'rare',
    bestViewingTime: '9:30 PM',
    azimuth: 120,
    altitude: 45,
    direction: 'East-Southeast',
    equipment: 'telescope',
    apparentMagnitude: 9.4,
    isVisible: true,
  },
  {
    id: '99942',
    name: 'Apophis',
    designation: '99942 Apophis (2004 MN4)',
    rarity: 'epic',
    bestViewingTime: '11:15 PM',
    azimuth: 150,
    altitude: 35,
    direction: 'Southeast',
    equipment: 'binoculars',
    apparentMagnitude: 8.2,
    isVisible: true,
  },
  {
    id: '16',
    name: 'Psyche',
    designation: '16 Psyche',
    rarity: 'legendary',
    bestViewingTime: '10:45 PM',
    azimuth: 90,
    altitude: 55,
    direction: 'East',
    equipment: 'telescope',
    apparentMagnitude: 9.8,
    isVisible: true,
  },
];

// Wrapper component to handle open/close state
function DrawerWrapper(args: any) {
  const [open, setOpen] = useState(true);

  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Mock header with trigger button */}
        <div className="flex items-center justify-between mb-8 bg-zinc-900/50 p-4 rounded-lg border-2 border-zinc-800">
          <h1 className="text-zinc-100 font-bold text-xl uppercase tracking-wider">
            NEO Dashboard
          </h1>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 rounded-lg text-cyan-400 font-bold text-sm uppercase tracking-wider transition-all"
          >
            <Telescope className="h-4 w-4" />
            <span>Sky Watch</span>
          </button>
        </div>

        {/* Mock dashboard content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-zinc-800/50 p-6 rounded-lg border-2 border-zinc-700 h-48">
            <h3 className="text-zinc-300 font-bold uppercase tracking-wider">
              Threat Assessment
            </h3>
          </div>
          <div className="bg-zinc-800/50 p-6 rounded-lg border-2 border-zinc-700 h-48">
            <h3 className="text-zinc-300 font-bold uppercase tracking-wider">
              Next Approaches
            </h3>
          </div>
        </div>

        <SkyWatchDrawer {...args} open={open} onOpenChange={setOpen} />
      </div>
    </div>
  );
}

/**
 * Default drawer with multiple observable asteroids
 * Clear weather conditions
 */
export const Default: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'San Francisco, CA',
      lat: 37.7749,
      lon: -122.4194,
    },
    observableTonight: sampleAsteroids,
    weatherCondition: 'clear',
  },
};

/**
 * Drawer with cloudy weather
 * Shows weather warning
 */
export const CloudyWeather: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Seattle, WA',
      lat: 47.6062,
      lon: -122.3321,
    },
    observableTonight: sampleAsteroids,
    weatherCondition: 'cloudy',
  },
};

/**
 * Partly cloudy conditions
 * Fair viewing weather
 */
export const PartlyCloudyWeather: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Austin, TX',
      lat: 30.2672,
      lon: -97.7431,
    },
    observableTonight: sampleAsteroids,
    weatherCondition: 'partly-cloudy',
  },
};

/**
 * Rainy weather
 * Poor viewing conditions
 */
export const RainyWeather: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Portland, OR',
      lat: 45.5152,
      lon: -122.6784,
    },
    observableTonight: sampleAsteroids,
    weatherCondition: 'rain',
  },
};

/**
 * Single observable asteroid
 * Minimal content
 */
export const SingleAsteroid: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'New York, NY',
      lat: 40.7128,
      lon: -74.006,
    },
    observableTonight: [sampleAsteroids[0]],
    weatherCondition: 'clear',
  },
};

/**
 * No observable asteroids tonight
 * Empty state
 */
export const NoAsteroidsVisible: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Miami, FL',
      lat: 25.7617,
      lon: -80.1918,
    },
    observableTonight: [],
    weatherCondition: 'clear',
  },
};

/**
 * Many asteroids visible
 * Demonstrates scrolling
 */
export const ManyAsteroids: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Denver, CO',
      lat: 39.7392,
      lon: -104.9903,
    },
    observableTonight: [
      ...sampleAsteroids,
      {
        id: '2019OK',
        name: '2019 OK',
        designation: '2019 OK',
        rarity: 'uncommon',
        bestViewingTime: '8:45 PM',
        azimuth: 80,
        altitude: 25,
        direction: 'East',
        equipment: 'binoculars',
        apparentMagnitude: 10.2,
        isVisible: true,
      },
      {
        id: '101955',
        name: 'Bennu',
        designation: '101955 Bennu',
        rarity: 'epic',
        bestViewingTime: '10:00 PM',
        azimuth: 135,
        altitude: 40,
        direction: 'Southeast',
        equipment: 'telescope',
        apparentMagnitude: 11.5,
        isVisible: true,
      },
      {
        id: '2024ZX',
        name: '2024 ZX',
        designation: '2024 ZX',
        rarity: 'common',
        bestViewingTime: '7:30 PM',
        azimuth: 70,
        altitude: 20,
        direction: 'East-Northeast',
        equipment: 'telescope',
        apparentMagnitude: 12.1,
        isVisible: true,
      },
    ],
    weatherCondition: 'clear',
  },
};

/**
 * Different location - Southern Hemisphere
 * Sydney, Australia
 */
export const SouthernHemisphere: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Sydney, Australia',
      lat: -33.8688,
      lon: 151.2093,
    },
    observableTonight: [
      {
        id: '433',
        name: '433 Eros',
        designation: '433 Eros',
        rarity: 'rare',
        bestViewingTime: '9:30 PM',
        azimuth: 180,
        altitude: 50,
        direction: 'South',
        equipment: 'telescope',
        apparentMagnitude: 9.4,
        isVisible: true,
      },
    ],
    weatherCondition: 'clear',
  },
};

/**
 * Naked eye observable asteroid
 * Very bright, no equipment needed
 */
export const NakedEyeVisible: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    location: {
      city: 'Los Angeles, CA',
      lat: 34.0522,
      lon: -118.2437,
    },
    observableTonight: [
      {
        id: '4-vesta',
        name: '4 Vesta',
        designation: '4 Vesta',
        rarity: 'legendary',
        bestViewingTime: '9:00 PM',
        azimuth: 110,
        altitude: 60,
        direction: 'East-Southeast',
        equipment: 'naked-eye',
        apparentMagnitude: 5.8,
        isVisible: true,
      },
    ],
    weatherCondition: 'clear',
  },
};
