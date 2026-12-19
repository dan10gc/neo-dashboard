import {
  Bell,
  ChevronRight,
  Eye,
  Info,
  Lock,
  MapPin,
  Moon,
  Settings,
  Sun,
  Telescope,
} from 'lucide-react';
import { useState } from 'react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { trackEvent } from '@/lib/analytics';

export interface SettingsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings?: {
    theme?: 'dark' | 'light';
    units?: {
      distance?: 'AU' | 'km' | 'LD';
      velocity?: 'km/s' | 'km/h' | 'mph';
      size?: 'meters' | 'kilometers' | 'miles';
    };
    location?: {
      city: string;
      autoDetect: boolean;
    };
    notifications?: {
      enabled: boolean;
      approaches: boolean;
      observable: boolean;
      hazardous: boolean;
      achievements: boolean;
    };
    display?: {
      compactMode: boolean;
      showFunFacts: boolean;
      showRarityScores: boolean;
    };
    equipment?: {
      nakedEye: boolean;
      binoculars: boolean;
      telescope: boolean;
      filterByEquipment: boolean;
    };
  };
  onSettingChange?: (category: string, key: string, value: any) => void;
  onClearData?: () => void;
}

type SettingsView = 'main' | 'location' | 'display' | 'notifications' | 'tracking' | 'privacy' | 'about';

export function SettingsPanel({
  open,
  onOpenChange,
  settings = {},
  onSettingChange,
  onClearData,
}: SettingsPanelProps) {
  const [currentView, setCurrentView] = useState<SettingsView>('main');

  const handleViewChange = (view: SettingsView) => {
    trackEvent('settings_opened', { section: view });
    setCurrentView(view);
  };

  const handleSettingChange = (category: string, key: string, value: any) => {
    // Track specific setting changes
    if (category === 'display' && key === 'theme') {
      trackEvent('theme_changed', { new_theme: value });
    } else if (category === 'units') {
      trackEvent('unit_changed', {
        unit_type: key as 'distance' | 'velocity' | 'size',
        old_value: settings.units?.[key as keyof typeof settings.units] || '',
        new_value: value,
      });
    } else if (category === 'notifications') {
      trackEvent('notifications_toggled', {
        enabled: key === 'enabled' ? value : settings.notifications?.enabled || false,
        notification_type: key !== 'enabled' ? (key as 'approaches' | 'observable' | 'hazardous' | 'achievements') : undefined,
      });
    }

    // Call original handler
    onSettingChange?.(category, key, value);
  };

  const handleClearData = () => {
    trackEvent('data_cleared', {});
    onClearData?.();
  };

  // Main menu view
  if (currentView === 'main') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
          <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-zinc-800 border-2 border-zinc-700">
                <Settings className="h-6 w-6 text-zinc-400" />
              </div>
              <div>
                <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                  Settings
                </SheetTitle>
                <SheetDescription className="text-zinc-500 text-xs uppercase tracking-wider mt-1">
                  Customize your experience
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-2">
            {/* Location & Observation */}
            <button
              onClick={() => handleViewChange('location')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30">
                <MapPin className="h-5 w-5 text-green-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  Location & Observation
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  {settings.location?.city || 'Not set'}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>

            {/* Display & Units */}
            <button
              onClick={() => handleViewChange('display')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <Eye className="h-5 w-5 text-blue-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  Display & Units
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  Theme, units, preferences
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>

            {/* Notifications */}
            <button
              onClick={() => handleViewChange('notifications')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                <Bell className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  Notifications
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  {settings.notifications?.enabled ? 'Enabled' : 'Disabled'}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>

            {/* Tracking & Equipment */}
            <button
              onClick={() => handleViewChange('tracking')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/30">
                <Telescope className="h-5 w-5 text-purple-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  Tracking & Equipment
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  Auto-track, rarity scores
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>

            {/* Privacy & Data */}
            <button
              onClick={() => handleViewChange('privacy')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30">
                <Lock className="h-5 w-5 text-red-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  Privacy & Data
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  Clear data, analytics
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>

            {/* About */}
            <button
              onClick={() => handleViewChange('about')}
              className="w-full flex items-center gap-3 p-4 bg-zinc-900/50 hover:bg-zinc-800/50 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg transition-all group"
            >
              <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                <Info className="h-5 w-5 text-cyan-400" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-zinc-100 font-bold text-sm uppercase tracking-wider">
                  About
                </div>
                <div className="text-zinc-500 text-xs mt-0.5">
                  Version, data source, help
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-zinc-600 group-hover:text-zinc-500" />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Display & Units view
  if (currentView === 'display') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
          <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
            <button
              onClick={() => handleViewChange('main')}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider mb-2"
            >
              ← Back
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 border-2 border-blue-500/30">
                <Eye className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                  Display & Units
                </SheetTitle>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-6">
            {/* Theme */}
            <div>
              <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-3">
                Theme
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleSettingChange('display', 'theme', 'dark')}
                  className={`flex items-center gap-2 p-3 border-2 rounded-lg transition-all ${
                    settings.theme === 'dark'
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <Moon className="h-4 w-4 text-blue-400" />
                  <span className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                    Dark
                  </span>
                </button>
                <button
                  onClick={() => handleSettingChange('display', 'theme', 'light')}
                  className={`flex items-center gap-2 p-3 border-2 rounded-lg transition-all ${
                    settings.theme === 'light'
                      ? 'bg-yellow-500/10 border-yellow-500/30'
                      : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <Sun className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                    Light
                  </span>
                </button>
              </div>
            </div>

            {/* Unit Preferences */}
            <div>
              <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-3">
                Unit Preferences
              </h4>
              <div className="space-y-3">
                {/* Distance */}
                <div>
                  <label className="text-zinc-500 text-xs mb-2 block">Distance</label>
                  <select
                    value={settings.units?.distance || 'AU'}
                    onChange={(e) => handleSettingChange('units', 'distance', e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border-2 border-zinc-800 rounded text-zinc-300 text-sm font-mono focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="AU">Astronomical Units (AU)</option>
                    <option value="km">Kilometers (km)</option>
                    <option value="LD">Lunar Distance (LD)</option>
                  </select>
                </div>

                {/* Velocity */}
                <div>
                  <label className="text-zinc-500 text-xs mb-2 block">Velocity</label>
                  <select
                    value={settings.units?.velocity || 'km/s'}
                    onChange={(e) => handleSettingChange('units', 'velocity', e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border-2 border-zinc-800 rounded text-zinc-300 text-sm font-mono focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="km/s">Kilometers per second (km/s)</option>
                    <option value="km/h">Kilometers per hour (km/h)</option>
                    <option value="mph">Miles per hour (mph)</option>
                  </select>
                </div>

                {/* Size */}
                <div>
                  <label className="text-zinc-500 text-xs mb-2 block">Size</label>
                  <select
                    value={settings.units?.size || 'meters'}
                    onChange={(e) => handleSettingChange('units', 'size', e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border-2 border-zinc-800 rounded text-zinc-300 text-sm font-mono focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="meters">Meters (m)</option>
                    <option value="kilometers">Kilometers (km)</option>
                    <option value="miles">Miles (mi)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Display Options */}
            <div>
              <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-3">
                Display Options
              </h4>
              <div className="space-y-3">
                <ToggleSetting
                  label="Compact Mode"
                  description="Show denser layout with more information"
                  checked={settings.display?.compactMode || false}
                  onChange={(checked) => handleSettingChange('display', 'compactMode', checked)}
                />
                <ToggleSetting
                  label="Show Fun Facts"
                  description="Display interesting trivia about asteroids"
                  checked={settings.display?.showFunFacts !== false}
                  onChange={(checked) => handleSettingChange('display', 'showFunFacts', checked)}
                />
                <ToggleSetting
                  label="Show Rarity Scores"
                  description="Display rarity badges (Common, Rare, Epic, etc.)"
                  checked={settings.display?.showRarityScores !== false}
                  onChange={(checked) => handleSettingChange('display', 'showRarityScores', checked)}
                />
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Notifications view
  if (currentView === 'notifications') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
          <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
            <button
              onClick={() => handleViewChange('main')}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider mb-2"
            >
              ← Back
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-yellow-500/10 border-2 border-yellow-500/30">
                <Bell className="h-6 w-6 text-yellow-400" />
              </div>
              <div>
                <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                  Notifications
                </SheetTitle>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-6">
            {/* Master Toggle */}
            <ToggleSetting
              label="Enable Notifications"
              description="Receive browser notifications for important events"
              checked={settings.notifications?.enabled || false}
              onChange={(checked) => handleSettingChange('notifications', 'enabled', checked)}
              highlighted
            />

            {/* Notification Types */}
            <div>
              <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-3">
                Notify Me About
              </h4>
              <div className="space-y-3">
                <ToggleSetting
                  label="New Close Approaches"
                  description="When new asteroids are detected approaching Earth"
                  checked={settings.notifications?.approaches !== false}
                  onChange={(checked) => handleSettingChange('notifications', 'approaches', checked)}
                  disabled={!settings.notifications?.enabled}
                />
                <ToggleSetting
                  label="Observable Tonight"
                  description="When asteroids become visible from your location"
                  checked={settings.notifications?.observable !== false}
                  onChange={(checked) => handleSettingChange('notifications', 'observable', checked)}
                  disabled={!settings.notifications?.enabled}
                />
                <ToggleSetting
                  label="Hazardous Asteroids"
                  description="When potentially hazardous asteroids are detected"
                  checked={settings.notifications?.hazardous !== false}
                  onChange={(checked) => handleSettingChange('notifications', 'hazardous', checked)}
                  disabled={!settings.notifications?.enabled}
                />
                <ToggleSetting
                  label="Achievements & Milestones"
                  description="When you unlock new achievements"
                  checked={settings.notifications?.achievements !== false}
                  onChange={(checked) => handleSettingChange('notifications', 'achievements', checked)}
                  disabled={!settings.notifications?.enabled}
                />
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // About view
  if (currentView === 'about') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
          <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
            <button
              onClick={() => handleViewChange('main')}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider mb-2"
            >
              ← Back
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10 border-2 border-cyan-500/30">
                <Info className="h-6 w-6 text-cyan-400" />
              </div>
              <div>
                <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                  About
                </SheetTitle>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-6">
            <div className="bg-zinc-900/50 border-2 border-zinc-800 rounded-lg p-4">
              <div className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Version</div>
              <div className="text-zinc-300 font-bold font-mono">1.0.0</div>
            </div>

            <div className="bg-zinc-900/50 border-2 border-zinc-800 rounded-lg p-4">
              <div className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Data Source</div>
              <div className="text-zinc-300 font-bold">NASA NEO API</div>
              <div className="text-zinc-500 text-xs mt-1">Real-time asteroid tracking data</div>
            </div>

            <div className="bg-zinc-900/50 border-2 border-zinc-800 rounded-lg p-4">
              <div className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Last Updated</div>
              <div className="text-zinc-300 font-mono text-sm">
                {new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </div>
            </div>

            <div className="space-y-2">
              <button className="w-full py-3 px-4 bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 rounded-lg text-cyan-400 text-xs font-bold uppercase tracking-wider transition-all">
                View Changelog
              </button>
              <button className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-300 text-xs font-bold uppercase tracking-wider transition-all">
                Documentation
              </button>
              <button className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-300 text-xs font-bold uppercase tracking-wider transition-all">
                Report Issue
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Privacy view
  if (currentView === 'privacy') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
          <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
            <button
              onClick={() => handleViewChange('main')}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider mb-2"
            >
              ← Back
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/10 border-2 border-red-500/30">
                <Lock className="h-6 w-6 text-red-400" />
              </div>
              <div>
                <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                  Privacy & Data
                </SheetTitle>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-6">
            <div className="bg-zinc-900/50 border-2 border-zinc-800 rounded-lg p-4">
              <h4 className="text-zinc-300 font-bold text-sm uppercase tracking-wider mb-2">
                Data Storage
              </h4>
              <p className="text-zinc-500 text-xs leading-relaxed">
                All your preferences and tracking data are stored locally in your browser.
                Nothing is sent to external servers.
              </p>
            </div>

            <div>
              <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-3">
                Danger Zone
              </h4>
              <button
                onClick={() => {
                  if (confirm('Are you sure? This will clear all your data and preferences.')) {
                    handleClearData();
                  }
                }}
                className="w-full py-3 px-4 bg-red-900/20 hover:bg-red-900/30 border-2 border-red-700 hover:border-red-600 rounded-lg text-red-400 text-xs font-bold uppercase tracking-wider transition-all"
              >
                Clear All Data
              </button>
              <p className="text-zinc-600 text-xs mt-2">
                This will remove all tracked asteroids, preferences, and settings.
              </p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return null;
}

// Helper component for toggle settings
function ToggleSetting({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  highlighted = false,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg border-2 transition-all ${
        highlighted
          ? 'bg-cyan-500/5 border-cyan-500/30'
          : 'bg-zinc-900/50 border-zinc-800'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      <div className="flex-1">
        <div className="text-zinc-300 font-bold text-sm mb-1">{label}</div>
        <div className="text-zinc-500 text-xs leading-relaxed">{description}</div>
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          disabled
            ? 'bg-zinc-800 cursor-not-allowed'
            : checked
            ? 'bg-cyan-500'
            : 'bg-zinc-700 hover:bg-zinc-600'
        }`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
