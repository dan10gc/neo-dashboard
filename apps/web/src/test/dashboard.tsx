import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactElement } from "react";
import { afterEach, beforeEach, vi } from "vitest";

import { Dashboard } from "@/features/dashboard/dashboard";
import { resetSkyWatchFlagWait } from "@/features/sky-watch/hooks/useSkyWatchEnabled";
import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";
import type { SpecialEvent } from "@/types/special-events";

import { worker } from "./mocks/browser";
import { mockEventStream } from "./mocks/event-stream";

export const API_URL = "http://localhost:3001";

let activeEvents: SpecialEvent[] = [];

/** Sets the active special events, which the event stream and the API return. */
export const mockActiveEvents = (events: SpecialEvent[]) => {
  activeEvents = events;
};

/**
 * Gives each test the environment the dashboard needs: API settings, no active
 * events and a mock event stream. Use `getStream` to send messages through it.
 */
export function setupDashboardTests() {
  let getStream: ReturnType<typeof mockEventStream>;

  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", API_URL);
    vi.stubEnv("VITE_NASA_API_KEY", "TEST_API_KEY");
    mockActiveEvents([]);
    resetSkyWatchFlagWait();
    getStream = mockEventStream(API_URL, () => activeEvents);
    worker.use(
      http.get(`${API_URL}/api/events/active`, () =>
        HttpResponse.json({ activeEvents, total: activeEvents.length })
      )
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  return { getStream: () => getStream() };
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
