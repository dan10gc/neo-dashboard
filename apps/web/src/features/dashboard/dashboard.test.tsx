import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  mockSpecialEvent1,
  mockSpecialEvent2,
  mockSpecialEvent3,
} from "@/test/fixtures/specialEvents";
import { MockEventSource } from "@/test/mocks/event-source";
import { server } from "@/test/mocks/server";
import type { SpecialEvent } from "@/types/special-events";

import { Dashboard } from "./dashboard";

const API_URL = "http://localhost:3001";

const criticalEvent = mockSpecialEvent1;
const highPriorityEvent = mockSpecialEvent2;
const laterCriticalEvent = mockSpecialEvent3;

describe("Dashboard special event banner", () => {
  let eventSource: MockEventSource;

  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", API_URL);
    eventSource = new MockEventSource(`${API_URL}/api/events/stream`);
    vi.stubGlobal(
      "EventSource",
      class {
        constructor() {
          return eventSource;
        }
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const renderDashboard = (activeEvents: SpecialEvent[]) => {
    server.use(
      http.get(`${API_URL}/api/events/active`, () =>
        HttpResponse.json({ activeEvents, total: activeEvents.length })
      )
    );
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <Dashboard data={undefined} isLoading={false} error={null} />
      </QueryClientProvider>
    );
  };

  const dismissBanner = () =>
    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss notification" })
    );

  it("shows the next active event after the top one is dismissed", async () => {
    renderDashboard([criticalEvent, highPriorityEvent]);
    expect(await screen.findByText(criticalEvent.name)).toBeInTheDocument();

    dismissBanner();

    expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    expect(screen.getByText(highPriorityEvent.name)).toBeInTheDocument();
  });

  it.each([
    { priority: "the same", laterEvent: laterCriticalEvent },
    { priority: "lower", laterEvent: highPriorityEvent },
  ])(
    "shows a later event with $priority priority after a dismissal",
    async ({ laterEvent }) => {
      renderDashboard([criticalEvent]);
      await screen.findByText(criticalEvent.name);
      dismissBanner();

      act(() => eventSource.simulateEvent("event:new", laterEvent));

      expect(await screen.findByText(laterEvent.name)).toBeInTheDocument();
      expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    }
  );

  it("keeps a dismissed event hidden when it is updated", async () => {
    renderDashboard([criticalEvent, highPriorityEvent]);
    await screen.findByText(criticalEvent.name);
    dismissBanner();

    act(() => {
      eventSource.simulateEvent("event:update", {
        ...criticalEvent,
        name: "Oumuamua (updated)",
      });
      // Renamed too, so the test can tell when the updates have rendered
      eventSource.simulateEvent("event:update", {
        ...highPriorityEvent,
        name: "NEOWISE (updated)",
      });
    });

    expect(await screen.findByText("NEOWISE (updated)")).toBeInTheDocument();
    expect(screen.queryByText("Oumuamua (updated)")).not.toBeInTheDocument();
  });
});
