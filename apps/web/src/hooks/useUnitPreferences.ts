import { useEffect, useState } from 'react';

import { readStorage, writeStorage } from '@/lib/storage';
import type { DiameterUnit, DistanceUnit } from '@/lib/units';

// The units each toggle cycles through. The first one is the default.
const DIAMETER_UNITS: DiameterUnit[] = ['km', 'mi', 'm'];
const DISTANCE_UNITS: DistanceUnit[] = ['AU', 'LD', 'km'];

const loadUnit = <T extends string>(key: string, units: T[]): T => {
  const saved = readStorage(key);
  return units.find((unit) => unit === saved) ?? units[0];
};

const nextUnit = <T extends string>(current: T, units: T[]): T =>
  units[(units.indexOf(current) + 1) % units.length];

/**
 * Hook to manage user preferences for unit display
 * Preferences are persisted to localStorage
 */
export const useUnitPreferences = () => {
  // Load from localStorage or use defaults
  const [diameterUnit, setDiameterUnit] = useState<DiameterUnit>(() =>
    loadUnit('diameterUnit', DIAMETER_UNITS)
  );

  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(() =>
    loadUnit('distanceUnit', DISTANCE_UNITS)
  );

  // Persist to localStorage whenever unit changes
  useEffect(() => {
    writeStorage('diameterUnit', diameterUnit);
  }, [diameterUnit]);

  useEffect(() => {
    writeStorage('distanceUnit', distanceUnit);
  }, [distanceUnit]);

  // Toggle functions to cycle through units
  const toggleDiameterUnit = () => {
    setDiameterUnit(nextUnit(diameterUnit, DIAMETER_UNITS));
  };

  const toggleDistanceUnit = () => {
    setDistanceUnit(nextUnit(distanceUnit, DISTANCE_UNITS));
  };

  return {
    diameterUnit,
    distanceUnit,
    toggleDiameterUnit,
    toggleDistanceUnit
  };
};
