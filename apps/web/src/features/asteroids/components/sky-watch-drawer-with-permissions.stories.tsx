import type { Meta, StoryObj } from '@storybook/react-vite';
import { Telescope } from 'lucide-react';
import { useState } from 'react';

import type { ObservableAsteroid } from './sky-watch-drawer';
import { SkyWatchDrawerWithPermissions } from './sky-watch-drawer-with-permissions';

const meta = {
  title: 'Features/Asteroids/SkyWatchDrawerWithPermissions',
  component: SkyWatchDrawerWithPermissions,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [{ name: 'dark', value: '#0a0a0f' }],
    },
  },
} satisfies Meta<typeof SkyWatchDrawerWithPermissions>;

export default meta;
type Story = StoryObj<typeof meta>;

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

        <SkyWatchDrawerWithPermissions {...args} open={open} onOpenChange={setOpen} />
      </div>
    </div>
  );
}

/**
 * Location Permission: Not Requested
 * Shows initial state with explanation of why location is needed
 * Displays privacy information and action buttons
 */
export const LocationNotRequested: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    locationStatus: 'not-requested',
    observableTonight: [],
    onRequestLocation: () => alert('Requesting location permission...'),
  },
};

/**
 * Location Permission: Requesting
 * Shows loading state while waiting for user response
 */
export const LocationRequesting: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    locationStatus: 'requesting',
    observableTonight: [],
  },
};

/**
 * Location Permission: Denied
 * Shows error state with instructions to enable in browser
 * Offers manual location entry as alternative
 */
export const LocationDenied: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    locationStatus: 'denied',
    observableTonight: [],
  },
};

/**
 * Location Permission: Granted
 * Full featured view with location and observable asteroids
 */
export const LocationGranted: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    locationStatus: 'granted',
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
 * Location Granted - No Asteroids Visible
 * Shows empty state when no asteroids are observable
 */
export const LocationGrantedNoAsteroids: Story = {
  render: (args) => <DrawerWrapper {...args} />,
  args: {
    locationStatus: 'granted',
    location: {
      city: 'New York, NY',
      lat: 40.7128,
      lon: -74.006,
    },
    observableTonight: [],
    weatherCondition: 'clear',
  },
};

/**
 * Interactive Permission Flow
 * Demonstrates the full flow from request to granted
 */
export const InteractivePermissionFlow: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [locationStatus, setLocationStatus] = useState<
      'not-requested' | 'requesting' | 'granted' | 'denied'
    >('not-requested');
    const [location, setLocation] = useState<any>(null);

    const handleRequestLocation = () => {
      setLocationStatus('requesting');

      // Simulate browser geolocation API
      setTimeout(() => {
        // Simulate success (you can change to 'denied' to test that flow)
        setLocationStatus('granted');
        setLocation({
          city: 'San Francisco, CA',
          lat: 37.7749,
          lon: -122.4194,
        });
      }, 2000);
    };

    return (
      <div className="min-h-screen bg-zinc-950 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8 bg-zinc-900/50 p-4 rounded-lg border-2 border-zinc-800">
            <h1 className="text-zinc-100 font-bold text-xl uppercase tracking-wider">
              NEO Dashboard - Interactive Demo
            </h1>
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 rounded-lg text-cyan-400 font-bold text-sm uppercase tracking-wider transition-all"
            >
              <Telescope className="h-4 w-4" />
              <span>Sky Watch</span>
            </button>
          </div>

          {/* Debug panel */}
          <div className="mb-4 bg-zinc-900/50 p-4 rounded-lg border border-zinc-800">
            <div className="text-xs text-zinc-500 uppercase tracking-wider mb-2">
              Debug Controls
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setLocationStatus('not-requested');
                  setLocation(null);
                }}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded text-zinc-300 text-xs"
              >
                Reset
              </button>
              <button
                onClick={() => setLocationStatus('denied')}
                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-900/30 border border-red-700 rounded text-red-400 text-xs"
              >
                Simulate Deny
              </button>
              <button
                onClick={handleRequestLocation}
                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-900/30 border border-green-700 rounded text-green-400 text-xs"
              >
                Simulate Grant
              </button>
            </div>
            <div className="mt-2 text-xs text-zinc-400 font-mono">
              Status: <span className="text-cyan-400">{locationStatus}</span>
            </div>
          </div>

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

          <SkyWatchDrawerWithPermissions
            open={open}
            onOpenChange={setOpen}
            locationStatus={locationStatus}
            location={location}
            observableTonight={locationStatus === 'granted' ? sampleAsteroids : []}
            onRequestLocation={handleRequestLocation}
          />
        </div>
      </div>
    );
  },
};

/**
 * Comparison: All Permission States
 * Shows all 4 states side by side
 */
export const AllPermissionStates: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <h1 className="text-zinc-100 text-2xl font-bold uppercase tracking-wider mb-8">
          Location Permission States
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Not Requested */}
          <div className="border-2 border-zinc-800 rounded-lg p-4">
            <h2 className="text-cyan-400 font-bold uppercase tracking-wider mb-4 text-sm">
              1. Not Requested
            </h2>
            <div className="bg-zinc-900/50 p-4 rounded">
              <SkyWatchDrawerWithPermissions
                open={true}
                onOpenChange={() => {}}
                locationStatus="not-requested"
                onRequestLocation={() => alert('Request location')}
              />
            </div>
          </div>

          {/* Requesting */}
          <div className="border-2 border-zinc-800 rounded-lg p-4">
            <h2 className="text-cyan-400 font-bold uppercase tracking-wider mb-4 text-sm">
              2. Requesting
            </h2>
            <div className="bg-zinc-900/50 p-4 rounded">
              <SkyWatchDrawerWithPermissions
                open={true}
                onOpenChange={() => {}}
                locationStatus="requesting"
              />
            </div>
          </div>

          {/* Denied */}
          <div className="border-2 border-zinc-800 rounded-lg p-4">
            <h2 className="text-red-400 font-bold uppercase tracking-wider mb-4 text-sm">
              3. Denied
            </h2>
            <div className="bg-zinc-900/50 p-4 rounded">
              <SkyWatchDrawerWithPermissions
                open={true}
                onOpenChange={() => {}}
                locationStatus="denied"
              />
            </div>
          </div>

          {/* Granted */}
          <div className="border-2 border-zinc-800 rounded-lg p-4">
            <h2 className="text-green-400 font-bold uppercase tracking-wider mb-4 text-sm">
              4. Granted
            </h2>
            <div className="bg-zinc-900/50 p-4 rounded">
              <SkyWatchDrawerWithPermissions
                open={true}
                onOpenChange={() => {}}
                locationStatus="granted"
                location={{
                  city: 'San Francisco, CA',
                  lat: 37.7749,
                  lon: -122.4194,
                }}
                observableTonight={sampleAsteroids}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  ),
};
