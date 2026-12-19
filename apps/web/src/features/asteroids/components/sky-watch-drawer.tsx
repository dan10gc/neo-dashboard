import { AlertCircle, Clock, CloudRain, Compass, Eye, MapPin, Telescope } from 'lucide-react';
import { useState } from 'react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

import { SkyChart } from './sky-chart';

export interface ObservableAsteroid {
  id: string;
  name: string;
  designation: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  bestViewingTime: string;
  azimuth: number; // Direction in degrees (0-360)
  altitude: number; // Height above horizon (0-90)
  direction: string; // E.g., "East-Southeast"
  equipment: 'naked-eye' | 'binoculars' | 'telescope';
  apparentMagnitude: number;
  isVisible: boolean;
}

export interface SkyWatchDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: {
    city: string;
    lat: number;
    lon: number;
  };
  observableTonight?: ObservableAsteroid[];
  weatherCondition?: 'clear' | 'partly-cloudy' | 'cloudy' | 'rain';
}

const rarityConfig = {
  common: { color: 'text-zinc-400', bg: 'bg-zinc-800/50', border: 'border-zinc-700' },
  uncommon: { color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  rare: { color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  epic: { color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  legendary: { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
};

const equipmentConfig = {
  'naked-eye': { icon: Eye, label: 'Naked Eye', color: 'text-green-400' },
  binoculars: { icon: Compass, label: 'Binoculars', color: 'text-cyan-400' },
  telescope: { icon: Telescope, label: 'Telescope', color: 'text-purple-400' },
};

const weatherConfig = {
  clear: { icon: '✨', label: 'Clear Skies', color: 'text-green-400', bg: 'bg-green-500/10' },
  'partly-cloudy': { icon: '⛅', label: 'Partly Cloudy', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  cloudy: { icon: '☁️', label: 'Cloudy', color: 'text-zinc-400', bg: 'bg-zinc-800/50' },
  rain: { icon: '🌧️', label: 'Rain', color: 'text-red-400', bg: 'bg-red-500/10' },
};

export function SkyWatchDrawer({
  open,
  onOpenChange,
  location = { city: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 },
  observableTonight = [],
  weatherCondition = 'clear',
}: SkyWatchDrawerProps) {
  const [selectedAsteroid, setSelectedAsteroid] = useState<ObservableAsteroid | null>(null);
  const weather = weatherConfig[weatherCondition];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto bg-zinc-950 border-l-2 border-cyan-700/50">
        <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 border-2 border-cyan-500/30">
              <Telescope className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                Sky Watch
              </SheetTitle>
              <SheetDescription className="text-zinc-500 text-xs uppercase tracking-wider mt-1">
                Observable Asteroids
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Location & Weather */}
        <div className="space-y-3 mb-6">
          {/* Location */}
          <div className="flex items-center gap-3 bg-zinc-900/50 p-3 rounded-lg border border-zinc-800">
            <MapPin className="h-4 w-4 text-cyan-400 flex-shrink-0" />
            <div className="flex-1">
              <div className="text-xs text-zinc-500 uppercase tracking-wider">Location</div>
              <div className="text-sm text-zinc-300 font-mono">{location.city}</div>
            </div>
            <button className="text-xs text-cyan-400 hover:text-cyan-300 uppercase tracking-wider font-bold">
              Change
            </button>
          </div>

          {/* Weather */}
          <div className={`flex items-center gap-3 p-3 rounded-lg border ${weather.bg} border-zinc-800`}>
            <span className="text-2xl">{weather.icon}</span>
            <div className="flex-1">
              <div className="text-xs text-zinc-500 uppercase tracking-wider">Tonight's Weather</div>
              <div className={`text-sm font-bold uppercase tracking-wider ${weather.color}`}>
                {weather.label}
              </div>
            </div>
          </div>
        </div>

        {/* Observable Asteroids List */}
        <div className="space-y-4 mb-6">
          <div className="flex items-center gap-2 pb-2 border-b-2 border-zinc-800">
            <Clock className="h-4 w-4 text-cyan-400" />
            <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider">
              Observable Tonight
            </h3>
            <span className="ml-auto text-xs text-zinc-500 font-mono">
              {observableTonight.length} OBJECTS
            </span>
          </div>

          {observableTonight.length === 0 ? (
            <div className="text-center py-8 text-zinc-500">
              <AlertCircle className="h-8 w-8 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No asteroids visible tonight</p>
              <p className="text-xs mt-1">Check back later</p>
            </div>
          ) : (
            <div className="space-y-3">
              {observableTonight.map((asteroid) => {
                const rarity = rarityConfig[asteroid.rarity];
                const equipment = equipmentConfig[asteroid.equipment];
                const EquipmentIcon = equipment.icon;

                return (
                  <div
                    key={asteroid.id}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-cyan-500/50 ${
                      selectedAsteroid?.id === asteroid.id
                        ? 'border-cyan-500/50 bg-cyan-500/5'
                        : `${rarity.border} ${rarity.bg}`
                    }`}
                    onClick={() => setSelectedAsteroid(asteroid)}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="text-zinc-100 font-bold text-base mb-1">
                          {asteroid.name}
                        </h4>
                        <p className="text-zinc-500 text-xs font-mono">{asteroid.designation}</p>
                      </div>
                      <div
                        className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${rarity.color} ${rarity.bg} border ${rarity.border}`}
                      >
                        {asteroid.rarity}
                      </div>
                    </div>

                    {/* Viewing Info */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                          Best Time
                        </div>
                        <div className="text-sm text-cyan-400 font-bold">
                          {asteroid.bestViewingTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                          Direction
                        </div>
                        <div className="text-sm text-cyan-400 font-bold">{asteroid.direction}</div>
                      </div>
                    </div>

                    {/* Equipment & Altitude */}
                    <div className="flex items-center gap-3 text-xs">
                      <div className={`flex items-center gap-1.5 ${equipment.color}`}>
                        <EquipmentIcon className="h-3.5 w-3.5" />
                        <span className="font-mono">{equipment.label}</span>
                      </div>
                      <div className="text-zinc-500">•</div>
                      <div className="text-zinc-400 font-mono">
                        {asteroid.altitude}° above horizon
                      </div>
                    </div>

                    {/* Sky Chart Button */}
                    {selectedAsteroid?.id === asteroid.id && (
                      <button className="mt-3 w-full py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-500/50 rounded text-cyan-400 text-xs font-bold uppercase tracking-wider transition-colors">
                        View Sky Chart
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sky Chart (when asteroid selected) */}
        {selectedAsteroid && (
          <div className="mb-6 border-t-2 border-zinc-800 pt-6">
            <div className="mb-3">
              <h4 className="text-zinc-300 text-sm font-bold uppercase tracking-wider mb-1">
                Sky Chart: {selectedAsteroid.name}
              </h4>
              <p className="text-xs text-zinc-500">
                Look {selectedAsteroid.direction}, {selectedAsteroid.altitude}° above the horizon
              </p>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-lg border border-zinc-800">
              <SkyChart
                asteroidRA={selectedAsteroid.azimuth}
                asteroidDec={selectedAsteroid.altitude}
                asteroidName={selectedAsteroid.name}
                observerLat={location.lat}
                width={450}
                height={450}
                showConstellations={true}
                showCardinals={true}
              />
            </div>
          </div>
        )}

        {/* Tips Section */}
        <div className="bg-zinc-900/50 p-4 rounded-lg border border-zinc-800">
          <h4 className="text-cyan-400 text-xs font-bold uppercase tracking-wider mb-3">
            Observation Tips
          </h4>
          <ul className="space-y-2 text-xs text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span>Find a dark location away from city lights</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span>Allow 20-30 minutes for your eyes to adjust to darkness</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span>Use a red flashlight to preserve night vision</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span>Check moon phase - full moon makes faint objects harder to see</span>
            </li>
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}
