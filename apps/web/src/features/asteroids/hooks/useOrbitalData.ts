import { useQuery } from '@tanstack/react-query';

import type { JPLSBDBResponse, OrbitalData } from '../types/orbital-data';
import { transformOrbitalData } from '../types/orbital-data';

interface UseOrbitalDataOptions {
  asteroidId: string;
  enabled?: boolean;
}

/**
 * Hook to fetch orbital data from NASA JPL Small-Body Database API
 *
 * @param asteroidId - NASA JPL SPK-ID or designation (e.g., "433", "2001433", "Eros")
 * @param enabled - Whether to enable the query (default: true)
 *
 * @example
 * const { data, isLoading, error } = useOrbitalData({ asteroidId: "433" });
 */
export function useOrbitalData({ asteroidId, enabled = true }: UseOrbitalDataOptions) {
  return useQuery<OrbitalData, Error>({
    queryKey: ['orbital-data', asteroidId],
    queryFn: async () => {
      const url = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(
        asteroidId
      )}&full-prec=false`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch orbital data: ${response.statusText}`);
      }

      const data = (await response.json()) as JPLSBDBResponse;

      // Check if the API returned an error
      if ('code' in data && 'message' in data) {
        throw new Error((data as any).message || 'Unknown API error');
      }

      return transformOrbitalData(data);
    },
    enabled: enabled && !!asteroidId,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours - orbital data doesn't change frequently
    gcTime: 7 * 24 * 60 * 60 * 1000, // 7 days
    retry: 2,
  });
}
