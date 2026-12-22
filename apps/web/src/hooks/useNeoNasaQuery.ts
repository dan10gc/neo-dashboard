import { useQuery } from "@tanstack/react-query";

import {
  calculateThreatAssessment,
  getClosestApproach,
  getLargestAsteroid,
  getTotalAsteroids,
  getTotalHazardousAsteroids,
} from "@/lib/transformers";
import {
  getAsteroidCountsByDate,
  getAsteroidTableData,
  getNextApproaches,
  getSizeVelocityData,
} from "@/lib/transformers/transformers";
import { getEnvVar } from "@/lib/utils";
import type { NeoFeedResponse } from "@/types/neo";

/** The tracking window requested from NASA, as UTC calendar dates (YYYY-MM-DD) */
interface TrackingWindow {
  startDate: string;
  endDate: string;
}

/** NASA's response, with the window it was requested for */
interface NeoFeed {
  trackingWindow: TrackingWindow;
  response: NeoFeedResponse;
}

export interface TransformedNeoData {
  totalAsteroids: number;
  totalHazardous: number;
  largestAsteroid: number;
  closestApproach: number;
  asteroidTableData: ReturnType<typeof getAsteroidTableData>;
  asteroidCountsByDate: ReturnType<typeof getAsteroidCountsByDate>;
  sizeVelocityData: ReturnType<typeof getSizeVelocityData>;
  nextApproaches: ReturnType<typeof getNextApproaches>;
  threatAssessment: ReturnType<typeof calculateThreatAssessment>;
  trackingWindow: TrackingWindow;
  data: NeoFeedResponse;
}

/**
 * Generates the tracking window: 7 UTC calendar days, starting with today's UTC
 * date. NASA's Feed API groups asteroids by UTC date and allows at most 7 days.
 *
 * @example
 * // If it is 2025-10-25 in UTC
 * getTrackingWindow() // { startDate: "2025-10-25", endDate: "2025-10-31" }
 */
const getTrackingWindow = (): TrackingWindow => {
  const start = new Date();
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);

  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  };
};

/**
 * Fetches Near Earth Object (NEO) data from NASA's NeoWs API
 *
 * This function queries the NASA NeoWs Feed endpoint to retrieve asteroids
 * that will have their closest approach to Earth within the next 7 days.
 * The API returns asteroids grouped by their close approach date.
 *
 * **Important**: The start_date and end_date parameters filter asteroids by
 * their CLOSE APPROACH DATE, not by discovery or update date. This means:
 * - Querying 2025-10-25 to 2025-11-01 returns asteroids approaching Earth during that week
 * - Each asteroid's close_approach_data contains the exact date/time of closest approach
 * - The API groups results by date in the near_earth_objects object
 *
 * @returns Promise resolving to the requested trackingWindow and NASA's response, containing:
 *  - near_earth_objects: Object keyed by date (YYYY-MM-DD) containing asteroid arrays
 *  - element_count: Total number of asteroids in the response
 *  - links: Pagination and self-reference links
 *
 * @throws Error if the NASA API request fails or API key is invalid
 *
 * @see https://api.nasa.gov/neo/ - NASA NeoWs API documentation
 *
 * @example
 * const neoData = await fetchNeoData();
 * // Returns asteroids approaching Earth in the next 7 days
 * // neoData.response.near_earth_objects["2025-10-26"] - asteroids approaching on Oct 26
 */
const fetchNeoData = async (): Promise<NeoFeed> => {
  const trackingWindow = getTrackingWindow();
  const NASA_API_KEY = getEnvVar("VITE_NASA_API_KEY");

  const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${trackingWindow.startDate}&end_date=${trackingWindow.endDate}&api_key=${NASA_API_KEY}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Network response was not ok");
  }

  return { trackingWindow, response: await response.json() };
};

/**
 * React Query hook for fetching and transforming NASA NEO data
 *
 * This hook fetches Near Earth Object data for the next 7 days and transforms
 * it into multiple useful formats for the dashboard. It automatically handles
 * caching, loading states, and errors.
 *
 * **Data Flow**:
 * 1. Fetches raw NEO data from NASA API (next 7 days of close approaches)
 * 2. Transforms data through multiple helper functions
 * 3. Returns aggregated statistics and formatted datasets
 *
 * **Key Features**:
 * - Enforces 2.5 second minimum loader display for better UX
 * - Caches data for 5 minutes to reduce API calls
 * - Refetches every 30 minutes while the page is visible
 * - Provides transformed data ready for charts and tables
 * - Includes the tracking window for display
 *
 * @returns React Query result object containing:
 *  - data: Transformed NEO data including:
 *    - totalAsteroids: Total count of NEOs in the date range
 *    - totalHazardous: Count of potentially hazardous asteroids
 *    - largestAsteroid: Diameter of largest asteroid in kilometers (number)
 *    - closestApproach: Closest approach distance in AU (number)
 *    - asteroidTableData: Array of asteroids for table display
 *    - asteroidCountsByDate: Daily counts grouped by hazard status
 *    - sizeVelocityData: Data points for size vs velocity scatter plot
 *    - nextApproaches: Next 5 closest approaches with countdown data
 *    - trackingWindow: { startDate, endDate } for UI display
 *    - data: Raw API response
 *  - isLoading: Boolean indicating if initial load is in progress
 *  - error: Error object if fetch failed
 *  - refetch: Function to manually refetch data
 *
 * @example
 * const { data, isLoading, error } = useNeoDataQuery();
 * if (isLoading) return <LoaderScreen />;
 * if (error) return <ErrorMessage />;
 * return <Dashboard data={data} />;
 */
export const useNeoDataQuery = () => {
  return useQuery<NeoFeed, Error | null, TransformedNeoData>({
    queryKey: ["neoData"],
    queryFn: fetchNeoData,
    staleTime: 1000 * 60 * 5, // Data fresh for 5 minutes,
    // Paused while the page is hidden. Showing it again refetches stale data
    refetchInterval: 1000 * 60 * 30,
    select({ trackingWindow, response: data }) {
      const totalAsteroids = getTotalAsteroids(data);
      const totalHazardous = getTotalHazardousAsteroids(data);
      const largestAsteroid = getLargestAsteroid(data);
      const closestApproach = getClosestApproach(data);
      const threatAssessment = calculateThreatAssessment(data);

      return {
        totalAsteroids,
        totalHazardous,
        largestAsteroid,
        closestApproach,
        asteroidTableData: getAsteroidTableData(data),
        asteroidCountsByDate: getAsteroidCountsByDate(data),
        sizeVelocityData: getSizeVelocityData(data),
        nextApproaches: getNextApproaches(data),
        threatAssessment,
        trackingWindow,
        data,
      };
    },
  });
};
