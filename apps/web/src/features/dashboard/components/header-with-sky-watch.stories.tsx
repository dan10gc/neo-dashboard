import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { SkyWatchDrawer } from '@/features/asteroids/components/sky-watch-drawer';

import { HeaderWithSkyWatch } from './header-with-sky-watch';

const meta = {
  title: 'Features/Dashboard/HeaderWithSkyWatch',
  component: HeaderWithSkyWatch,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0a0a0f' },
      ],
    },
  },
} satisfies Meta<typeof HeaderWithSkyWatch>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockDateRange = {
  startDate: '2025-01-08',
  endDate: '2025-01-15',
};

const mockObservableAsteroids = [
  {
    id: '433',
    name: '433 Eros',
    designation: '433 Eros',
    rarity: 'rare' as const,
    bestViewingTime: '9:30 PM',
    azimuth: 120,
    altitude: 45,
    direction: 'East-Southeast',
    equipment: 'telescope' as const,
    apparentMagnitude: 9.4,
    isVisible: true,
  },
  {
    id: '99942',
    name: 'Apophis',
    designation: '99942 Apophis (2004 MN4)',
    rarity: 'epic' as const,
    bestViewingTime: '11:15 PM',
    azimuth: 150,
    altitude: 35,
    direction: 'Southeast',
    equipment: 'binoculars' as const,
    apparentMagnitude: 8.2,
    isVisible: true,
  },
];

// Interactive wrapper with drawer
function InteractiveHeader(args: any) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithSkyWatch
          {...args}
          onSkyWatchClick={() => setDrawerOpen(true)}
        />

        {/* Mock dashboard content to show context */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          <div className="bg-zinc-800/50 border-2 border-zinc-700 rounded-sm p-6 h-48">
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Threat Assessment
            </h3>
          </div>
          <div className="bg-zinc-800/50 border-2 border-zinc-700 rounded-sm p-6 h-48">
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Next Close Approaches
            </h3>
          </div>
          <div className="bg-zinc-800/50 border-2 border-zinc-700 rounded-sm p-6 h-48">
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Surveillance Stats
            </h3>
          </div>
        </div>

        {/* Sky Watch Drawer */}
        <SkyWatchDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          observableTonight={mockObservableAsteroids}
          weatherCondition="clear"
        />
      </div>
    </div>
  );
}

/**
 * Variant 1: Minimal
 * Sky Watch icon positioned absolutely in top-right corner
 * Cleanest look, icon-only approach
 */
export const Minimal: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'minimal',
  },
};

/**
 * Variant 2: Icon Only (Recommended)
 * Sky Watch icon inline with the title
 * Balanced design, icon speaks for itself
 */
export const IconOnly: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'icon-only',
  },
};

/**
 * Variant 3: Icon with Label
 * Sky Watch button with telescope icon + "Sky Watch" text
 * More discoverable, clear call-to-action
 */
export const IconWithLabel: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'icon-with-label',
  },
};

/**
 * Variant 4: Full Toolbar
 * Multiple action buttons (Notifications, Sky Watch, Settings)
 * Sky Watch highlighted in cyan, others in gray
 * Most feature-rich option
 */
export const FullToolbar: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'full-toolbar',
  },
};

/**
 * Comparison View
 * All 4 variants side-by-side for easy comparison
 */
export const AllVariants: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6 space-y-12">
      <div className="max-w-7xl mx-auto space-y-16">
        <div>
          <h2 className="text-cyan-400 text-lg font-bold uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Variant 1: Minimal (Icon Top-Right)
          </h2>
          <HeaderWithSkyWatch
            dateRange={mockDateRange}
            variant="minimal"
            onSkyWatchClick={() => alert('Sky Watch clicked!')}
          />
        </div>

        <div>
          <h2 className="text-cyan-400 text-lg font-bold uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Variant 2: Icon Only (Inline)
          </h2>
          <HeaderWithSkyWatch
            dateRange={mockDateRange}
            variant="icon-only"
            onSkyWatchClick={() => alert('Sky Watch clicked!')}
          />
        </div>

        <div>
          <h2 className="text-cyan-400 text-lg font-bold uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Variant 3: Icon with Label
          </h2>
          <HeaderWithSkyWatch
            dateRange={mockDateRange}
            variant="icon-with-label"
            onSkyWatchClick={() => alert('Sky Watch clicked!')}
          />
        </div>

        <div>
          <h2 className="text-cyan-400 text-lg font-bold uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Variant 4: Full Toolbar
          </h2>
          <HeaderWithSkyWatch
            dateRange={mockDateRange}
            variant="full-toolbar"
            onSkyWatchClick={() => alert('Sky Watch clicked!')}
          />
        </div>
      </div>
    </div>
  ),
};

/**
 * Mobile View - Icon Only
 * Shows how it looks on smaller screens
 */
export const MobileIconOnly: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'icon-only',
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

/**
 * Mobile View - Icon with Label
 * Label hides on mobile (sm breakpoint)
 */
export const MobileIconWithLabel: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'icon-with-label',
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

/**
 * Mobile View - Full Toolbar
 * Shows how toolbar adapts on mobile
 */
export const MobileFullToolbar: Story = {
  render: (args) => <InteractiveHeader {...args} />,
  args: {
    dateRange: mockDateRange,
    variant: 'full-toolbar',
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};
