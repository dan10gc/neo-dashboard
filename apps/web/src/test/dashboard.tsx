import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, vi } from "vitest";

import { Dashboard } from "@/features/dashboard/dashboard";
import { resetSkyWatchFlagWait } from "@/features/sky-watch/hooks/useSkyWatchEnabled";
import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";

/** Gives each test the environment the dashboard needs. */
export function setupDashboardTests() {
  beforeEach(() => {
    vi.stubEnv("VITE_NASA_API_KEY", "TEST_API_KEY");
    resetSkyWatchFlagWait();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });
}

/** Renders with a new query client that doesn't retry, and returns both. */
export function renderWithQueryClient(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    ),
  };
}

/** Fetches the asteroid data again, as the dashboard does by itself. */
export const refetchNeoData = (queryClient: QueryClient) =>
  act(() => queryClient.refetchQueries({ queryKey: ["neoData"] }));

/** Renders the dashboard as it is once the asteroid data has loaded. */
export const renderDashboard = (data?: TransformedNeoData) =>
  renderWithQueryClient(
    <Dashboard data={data} isLoading={false} error={null} />
  );
