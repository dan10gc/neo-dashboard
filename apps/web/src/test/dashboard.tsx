import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactElement } from "react";
import { afterEach, beforeEach, vi } from "vitest";

import type { SpecialEvent } from "@/types/special-events";

import { MockEventSource } from "./mocks/event-source";
import { server } from "./mocks/server";

const API_URL = "http://localhost:3001";

/** Sets what the API returns as the active special events. */
export const mockActiveEvents = (activeEvents: SpecialEvent[]) =>
  server.use(
    http.get(`${API_URL}/api/events/active`, () =>
      HttpResponse.json({ activeEvents, total: activeEvents.length })
    )
  );

/**
 * Gives each test the environment the dashboard needs: API settings, no active
 * events and a mock event stream. Returns access to the open stream.
 */
export function setupDashboardTests() {
  let eventSource: MockEventSource | undefined;

  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", API_URL);
    vi.stubEnv("VITE_NASA_API_KEY", "TEST_API_KEY");
    vi.stubGlobal(
      "EventSource",
      class {
        constructor(url: string) {
          eventSource = new MockEventSource(url);
          return eventSource;
        }
      }
    );
    mockActiveEvents([]);
  });

  afterEach(() => {
    eventSource = undefined;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  return {
    getEventSource: () => {
      if (!eventSource) throw new Error("No event stream has been opened");
      return eventSource;
    },
  };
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
