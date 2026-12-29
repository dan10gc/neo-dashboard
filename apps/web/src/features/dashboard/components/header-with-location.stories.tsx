import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { ObservableAsteroid } from '@/features/asteroids/components/sky-watch-drawer';
import { SkyWatchDrawerWithPermissions } from '@/features/asteroids/components/sky-watch-drawer-with-permissions';
import { NotificationsPanel } from '@/features/notifications/components/notifications-panel';
import type { Notification } from '@/features/notifications/components/notifications-panel';
import { SettingsPanel } from '@/features/settings/components/settings-panel';

import { HeaderWithLocation } from './header-with-location';

const meta = {
  title: 'Features/Dashboard/HeaderWithLocation',
  component: HeaderWithLocation,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [{ name: 'dark', value: '#0a0a0f' }],
    },
  },
} satisfies Meta<typeof HeaderWithLocation>;

export default meta;
type Story = StoryObj<typeof meta>;

const mockDateRange = {
  startDate: '2025-01-08',
  endDate: '2025-01-15',
};

const mockObservableAsteroids: ObservableAsteroid[] = [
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

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'observable',
    title: 'Apophis Visible Tonight',
    message: 'Apophis will be visible at 9:30 PM from your location. Best viewing with binoculars.',
    timestamp: new Date(Date.now() - 5 * 60 * 1000),
    isRead: false,
    actionLabel: 'View Sky Chart',
  },
  {
    id: '2',
    type: 'achievement',
    title: 'Milestone Unlocked!',
    message: "You've tracked 25 asteroids. Keep going!",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    isRead: false,
    actionLabel: 'View Collection',
  },
  {
    id: '3',
    type: 'hazardous',
    title: 'New PHA Detected',
    message: 'Asteroid 2025 XY classified as potentially hazardous.',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
    isRead: true,
  },
];

/**
 * Full Interactive Demo
 * Complete header with all panels functional
 * Shows location, notifications, sky watch, and settings
 */
export const FullInteractiveDemo: Story = {
  render: () => {
    const [skyWatchOpen, setSkyWatchOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [locationStatus, setLocationStatus] = useState<'not-set' | 'granted' | 'denied'>('not-set');
    const [location, setLocation] = useState<any>(null);
    const [notifications, setNotifications] = useState(mockNotifications);
    const [settings, setSettings] = useState({
      theme: 'dark' as 'dark' | 'light',
      units: { distance: 'AU' as const, velocity: 'km/s' as const, size: 'meters' as const },
      notifications: { enabled: true, approaches: true, observable: true, hazardous: true, achievements: true },
      display: { compactMode: false, showFunFacts: true, showRarityScores: true },
    });

    const handleLocationClick = () => {
      if (locationStatus === 'not-set') {
        // Simulate granting location
        setLocationStatus('granted');
        setLocation({ city: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 });
      } else if (locationStatus === 'granted') {
        // Open location settings (could be a modal)
        alert('Location settings - you could show a modal to change location here');
      } else {
        // Try again
        setLocationStatus('not-set');
      }
    };

    return (
      <div className="min-h-screen bg-zinc-950 p-6">
        <div className="max-w-7xl mx-auto">
          <HeaderWithLocation
            dateRange={mockDateRange}
            locationStatus={locationStatus}
            location={location}
            notificationCount={notifications.filter(n => !n.isRead).length}
            onLocationClick={handleLocationClick}
            onNotificationsClick={() => setNotificationsOpen(true)}
            onSkyWatchClick={() => setSkyWatchOpen(true)}
            onSettingsClick={() => setSettingsOpen(true)}
          />

          {/* Mock dashboard content */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            <div className="bg-zinc-800/50 p-6 rounded-sm border-2 border-zinc-700 h-48">
              <h3 className="text-zinc-300 font-bold uppercase tracking-wider text-sm">
                Threat Assessment
              </h3>
            </div>
            <div className="bg-zinc-800/50 p-6 rounded-sm border-2 border-zinc-700 h-48">
              <h3 className="text-zinc-300 font-bold uppercase tracking-wider text-sm">
                Next Approaches
              </h3>
            </div>
            <div className="bg-zinc-800/50 p-6 rounded-sm border-2 border-zinc-700 h-48">
              <h3 className="text-zinc-300 font-bold uppercase tracking-wider text-sm">
                Statistics
              </h3>
            </div>
          </div>

          {/* All Panels */}
          <SkyWatchDrawerWithPermissions
            open={skyWatchOpen}
            onOpenChange={setSkyWatchOpen}
            locationStatus={locationStatus === 'granted' ? 'granted' : 'not-requested'}
            location={location}
            observableTonight={locationStatus === 'granted' ? mockObservableAsteroids : []}
            onRequestLocation={() => {
              setLocationStatus('granted');
              setLocation({ city: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 });
            }}
          />

          <NotificationsPanel
            open={notificationsOpen}
            onOpenChange={setNotificationsOpen}
            notifications={notifications}
            onMarkAsRead={(id) => {
              setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
            }}
            onMarkAllAsRead={() => {
              setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            }}
            onDeleteNotification={(id) => {
              setNotifications(prev => prev.filter(n => n.id !== id));
            }}
            onClearAll={() => setNotifications([])}
          />

          <SettingsPanel
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            settings={settings}
            onSettingChange={(category, key, value) => {
              setSettings(prev => ({
                ...prev,
                [category]: { ...prev[category as keyof typeof prev], [key]: value }
              }));
            }}
            onClearData={() => alert('Data cleared!')}
          />
        </div>
      </div>
    );
  },
};

/**
 * Location Not Set
 * Shows initial state before location is granted
 */
export const LocationNotSet: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithLocation
          dateRange={mockDateRange}
          locationStatus="not-set"
          notificationCount={3}
          onLocationClick={() => alert('Request location')}
          onNotificationsClick={() => alert('Open notifications')}
          onSkyWatchClick={() => alert('Open sky watch')}
          onSettingsClick={() => alert('Open settings')}
        />
      </div>
    </div>
  ),
};

/**
 * Location Granted
 * Shows header with location displayed
 */
export const LocationGranted: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithLocation
          dateRange={mockDateRange}
          locationStatus="granted"
          location={{ city: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 }}
          notificationCount={3}
          onLocationClick={() => alert('Change location')}
          onNotificationsClick={() => alert('Open notifications')}
          onSkyWatchClick={() => alert('Open sky watch')}
          onSettingsClick={() => alert('Open settings')}
        />
      </div>
    </div>
  ),
};

/**
 * Location Denied
 * Shows error state
 */
export const LocationDenied: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithLocation
          dateRange={mockDateRange}
          locationStatus="denied"
          notificationCount={0}
          onLocationClick={() => alert('Enable location')}
          onNotificationsClick={() => alert('Open notifications')}
          onSkyWatchClick={() => alert('Open sky watch')}
          onSettingsClick={() => alert('Open settings')}
        />
      </div>
    </div>
  ),
};

/**
 * With Many Notifications
 * Shows 9+ notification badge
 */
export const ManyNotifications: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithLocation
          dateRange={mockDateRange}
          locationStatus="granted"
          location={{ city: 'New York, NY', lat: 40.7128, lon: -74.006 }}
          notificationCount={12}
          onLocationClick={() => alert('Change location')}
          onNotificationsClick={() => alert('Open notifications')}
          onSkyWatchClick={() => alert('Open sky watch')}
          onSettingsClick={() => alert('Open settings')}
        />
      </div>
    </div>
  ),
};

/**
 * Mobile View
 * Responsive header on small screens
 */
export const MobileView: Story = {
  render: () => (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-7xl mx-auto">
        <HeaderWithLocation
          dateRange={mockDateRange}
          locationStatus="granted"
          location={{ city: 'Los Angeles, CA', lat: 34.0522, lon: -118.2437 }}
          notificationCount={5}
          onLocationClick={() => alert('Change location')}
          onNotificationsClick={() => alert('Open notifications')}
          onSkyWatchClick={() => alert('Open sky watch')}
          onSettingsClick={() => alert('Open settings')}
        />
      </div>
    </div>
  ),
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};
