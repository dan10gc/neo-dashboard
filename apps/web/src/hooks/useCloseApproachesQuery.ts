import type { CloseApproaches } from "@neo-monitor/api-contract";
import { queryOptions, useQuery } from "@tanstack/react-query";

const MINUTE_MS = 60 * 1000;

const fetchCloseApproaches = async (): Promise<CloseApproaches> => {
  const response = await fetch("/api/close-approaches");
  if (!response.ok) {
    throw new Error(`The close approaches API answered ${response.status}`);
  }
  return response.json() as Promise<CloseApproaches>;
};

const closeApproachesQuery = queryOptions({
  queryKey: ["closeApproaches"],
  queryFn: fetchCloseApproaches,
  staleTime: 5 * MINUTE_MS,
  // Paused while the page is hidden. Showing it again refetches stale data
  refetchInterval: 30 * MINUTE_MS,
});

/** The week of passes from our own API, which gets it from JPL every hour. */
export const useCloseApproachesQuery = () => useQuery(closeApproachesQuery);
