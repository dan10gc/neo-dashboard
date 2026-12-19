import type { Meta, StoryObj } from '@storybook/react-vite';

import { AsteroidCard } from './asteroid-card';
import type { AsteroidData } from './asteroid-card';

const meta = {
  title: 'Features/Asteroids/AsteroidCard',
  component: AsteroidCard,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#18181b' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof AsteroidCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Legendary asteroid - Apophis
 * The most famous potentially hazardous asteroid
 */
export const Legendary_Apophis: Story = {
  args: {
    asteroid: {
      id: '99942',
      name: 'Apophis',
      designation: '99942 Apophis (2004 MN4)',
      size: {
        min: 310,
        max: 340,
        unit: 'meters',
      },
      velocity: {
        value: 30.73,
        unit: 'km/s',
      },
      closeApproachDate: '2029-04-13',
      missDistance: {
        value: 31600,
        unit: 'km',
      },
      isPotentiallyHazardous: true,
      absoluteMagnitude: 19.7,
      discoveryDate: 'June 19, 2004',
      rarity: 'legendary',
      funFact:
        'On April 13, 2029, Apophis will pass so close to Earth that it will be visible to the naked eye and closer than some satellites!',
      comparisonSize: 'About 3 football fields long',
    },
  },
};

/**
 * Epic asteroid - Close approach with large size
 */
export const Epic_LargeApproach: Story = {
  args: {
    asteroid: {
      id: '101955',
      name: 'Bennu',
      designation: '101955 Bennu (1999 RQ36)',
      size: {
        min: 492,
        max: 510,
        unit: 'meters',
      },
      velocity: {
        value: 27.74,
        unit: 'km/s',
      },
      closeApproachDate: '2135-09-25',
      missDistance: {
        value: 7.5,
        unit: 'LD',
      },
      isPotentiallyHazardous: true,
      absoluteMagnitude: 20.9,
      discoveryDate: 'September 11, 1999',
      rarity: 'epic',
      funFact:
        'Bennu was the target of NASA\'s OSIRIS-REx mission, which successfully collected samples and returned them to Earth in 2023!',
      comparisonSize: 'Taller than the Empire State Building',
    },
  },
};

/**
 * Rare asteroid - Unusual composition
 */
export const Rare_MetalRich: Story = {
  args: {
    asteroid: {
      id: '16',
      name: 'Psyche',
      designation: '16 Psyche',
      size: {
        min: 200,
        max: 226,
        unit: 'kilometers',
      },
      velocity: {
        value: 22.5,
        unit: 'km/s',
      },
      closeApproachDate: '2025-12-15',
      missDistance: {
        value: 2.8,
        unit: 'AU',
      },
      isPotentiallyHazardous: false,
      absoluteMagnitude: 5.9,
      discoveryDate: 'March 17, 1852',
      rarity: 'rare',
      funFact:
        'Psyche is believed to be made almost entirely of metal - iron and nickel. It might be worth $10,000 quadrillion if we could mine it!',
      comparisonSize: 'About the size of Massachusetts',
    },
  },
};

/**
 * Uncommon asteroid - Notable size
 */
export const Uncommon_Notable: Story = {
  args: {
    asteroid: {
      id: '2019OK',
      name: '2019 OK',
      designation: '2019 OK',
      size: {
        min: 57,
        max: 130,
        unit: 'meters',
      },
      velocity: {
        value: 24.5,
        unit: 'km/s',
      },
      closeApproachDate: '2019-07-25',
      missDistance: {
        value: 72368,
        unit: 'km',
      },
      isPotentiallyHazardous: false,
      absoluteMagnitude: 23.9,
      discoveryDate: 'July 15, 2019',
      rarity: 'uncommon',
      funFact:
        'This "city-killer" asteroid was detected only days before its close approach, highlighting the importance of sky surveys!',
      comparisonSize: 'About the size of a city block',
    },
  },
};

/**
 * Common asteroid - Small and distant
 */
export const Common_SmallAndDistant: Story = {
  args: {
    asteroid: {
      id: '2024ZX',
      name: '2024 ZX',
      designation: '2024 ZX',
      size: {
        min: 15,
        max: 35,
        unit: 'meters',
      },
      velocity: {
        value: 18.2,
        unit: 'km/s',
      },
      closeApproachDate: '2025-11-10',
      missDistance: {
        value: 0.25,
        unit: 'AU',
      },
      isPotentiallyHazardous: false,
      absoluteMagnitude: 26.5,
      discoveryDate: 'October 12, 2024',
      rarity: 'common',
      funFact: 'Small asteroids like this pass Earth regularly - several per day!',
      comparisonSize: 'About the size of a house',
    },
  },
};

/**
 * Without fun fact
 * Tests minimal data display
 */
export const WithoutFunFact: Story = {
  args: {
    asteroid: {
      id: '2024AB',
      name: '2024 AB',
      designation: '2024 AB',
      size: {
        min: 45,
        max: 100,
        unit: 'meters',
      },
      velocity: {
        value: 20.1,
        unit: 'km/s',
      },
      closeApproachDate: '2025-01-15',
      missDistance: {
        value: 15,
        unit: 'LD',
      },
      isPotentiallyHazardous: false,
      absoluteMagnitude: 24.8,
      discoveryDate: 'January 1, 2024',
      rarity: 'common',
    },
  },
};

/**
 * Hazardous but common
 * Shows hazard warning on lower rarity
 */
export const HazardousCommon: Story = {
  args: {
    asteroid: {
      id: '2020CD3',
      name: '2020 CD3',
      designation: '2020 CD3',
      size: {
        min: 2,
        max: 3.5,
        unit: 'meters',
      },
      velocity: {
        value: 16.8,
        unit: 'km/s',
      },
      closeApproachDate: '2025-02-20',
      missDistance: {
        value: 0.05,
        unit: 'AU',
      },
      isPotentiallyHazardous: true,
      absoluteMagnitude: 31.5,
      discoveryDate: 'February 15, 2020',
      rarity: 'common',
      funFact: 'This tiny asteroid was briefly captured by Earth\'s gravity and became a temporary mini-moon!',
      comparisonSize: 'About the size of a car',
    },
  },
};

/**
 * All rarity levels side by side
 * Shows visual comparison of rarity colors
 */
export const AllRarities: Story = {
  render: () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      <AsteroidCard asteroid={(Legendary_Apophis.args as any).asteroid} />
      <AsteroidCard asteroid={(Epic_LargeApproach.args as any).asteroid} />
      <AsteroidCard asteroid={(Rare_MetalRich.args as any).asteroid} />
      <AsteroidCard asteroid={(Uncommon_Notable.args as any).asteroid} />
      <AsteroidCard asteroid={(Common_SmallAndDistant.args as any).asteroid} />
    </div>
  ),
};

/**
 * With close callback
 * Interactive example with close button
 */
export const WithCloseButton: Story = {
  args: {
    asteroid: (Legendary_Apophis.args as any).asteroid,
    onClose: () => alert('Close button clicked!'),
  },
};
