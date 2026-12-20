import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mockEventStream } from "@/test/mocks/event-stream";
import { worker } from "@/test/mocks/browser";
import type { SpecialEvent } from "@/types/special-events";

import {
  mockSpecialEvent1,
  mockSpecialEvent2,
  mockSpecialEvent3,
  mockSpecialEventsBatch,
  mockSpecialEventUpdated,
} from "../test/fixtures/specialEvents";
import { useSpecialEventsSSE } from "./useSpecialEventsSSE";

const API_URL = "http://localhost:3001";

describe("useSpecialEventsSSE", () => {
  let queryClient: QueryClient;
  let getStream: ReturnType<typeof mockEventStream>;

  beforeEach(() => {
    // Create a new QueryClient for each test
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    getStream = mockEventStream(API_URL);
    vi.stubEnv("VITE_API_URL", API_URL);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("should establish SSE connection on mount", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    // Connection should open immediately
    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    expect(result.current.status.reconnectAttempts).toBe(0);
  });

  it("should handle initial event batch", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Simulate receiving initial batch
    getStream().send({ event: "event:batch", data: mockSpecialEventsBatch });

    // Check that query cache was updated
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData).toBeDefined();
      expect(cachedData?.activeEvents).toHaveLength(3);
      expect(cachedData?.total).toBe(3);
      expect(cachedData?.activeEvents).toEqual(mockSpecialEventsBatch);
    });
  });

  it("should handle new event", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Set initial state with first two events
    queryClient.setQueryData(["special-events"], {
      activeEvents: [mockSpecialEvent1, mockSpecialEvent2],
      total: 2,
    });

    // Simulate receiving new event
    getStream().send({ event: "event:new", data: mockSpecialEvent3 });

    // Check that new event was prepended
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toHaveLength(3);
      expect(cachedData?.total).toBe(3);
      expect(cachedData?.activeEvents[0]).toEqual(mockSpecialEvent3);
      expect(cachedData?.activeEvents[1]).toEqual(mockSpecialEvent1);
      expect(cachedData?.activeEvents[2]).toEqual(mockSpecialEvent2);
    });
  });

  it("should handle event update", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Set initial state
    queryClient.setQueryData(["special-events"], {
      activeEvents: mockSpecialEventsBatch,
      total: 3,
    });

    // Simulate event update
    getStream().send({ event: "event:update", data: mockSpecialEventUpdated });

    // Check that event was updated
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toHaveLength(3);
      const updatedEvent = cachedData?.activeEvents.find(
        (evt) => evt.id === "evt-002"
      );
      expect(updatedEvent?.description).toBe("Updated: Comet now at peak brightness");
      expect(updatedEvent?.priority).toBe("critical");
    });
  });

  it("should handle event deletion", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Set initial state
    queryClient.setQueryData(["special-events"], {
      activeEvents: mockSpecialEventsBatch,
      total: 3,
    });

    // Simulate event deletion
    getStream().send({ event: "event:delete", data: { id: "evt-002" } });

    // Check that event was removed
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toHaveLength(2);
      expect(cachedData?.total).toBe(2);
      expect(cachedData?.activeEvents.find((evt) => evt.id === "evt-002")).toBeUndefined();
      expect(cachedData?.activeEvents.find((evt) => evt.id === "evt-001")).toBeDefined();
      expect(cachedData?.activeEvents.find((evt) => evt.id === "evt-003")).toBeDefined();
    });
  });

  it("should count failed attempts until the stream reconnects", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });
    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Drop the connection, then refuse the first attempt to reconnect
    worker.use(
      http.get(`${API_URL}/api/events/stream`, () => HttpResponse.error(), {
        once: true,
      })
    );
    getStream().send({ retry: 100 });
    getStream().close();

    await waitFor(() => {
      expect(result.current.status).toEqual({
        isConnected: false,
        reconnectAttempts: 1,
      });
    });
    await waitFor(() => {
      expect(result.current.status.reconnectAttempts).toBe(2);
    });
    await waitFor(() => {
      expect(result.current.status).toEqual({
        isConnected: true,
        reconnectAttempts: 0,
      });
    });
  });

  it("should stop receiving events after unmount", async () => {
    const { result, unmount } = renderHook(() => useSpecialEventsSSE(), {
      wrapper,
    });
    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    unmount();
    // MSW logs an error when it writes to a closed connection
    vi.spyOn(console, "error").mockImplementation(() => {});
    getStream().send({ event: "event:new", data: mockSpecialEvent1 });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(queryClient.getQueryData(["special-events"])).toBeUndefined();
  });

  it("should handle 'connected' event", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Simulate connected event (should not cause any errors)
    getStream().send({ event: "connected", data: {} });

    // Connection should still be active
    expect(result.current.status.isConnected).toBe(true);
  });

  it("should handle new event when cache is empty", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Don't set initial data - cache is empty

    // Simulate receiving new event
    getStream().send({ event: "event:new", data: mockSpecialEvent1 });

    // Check that event was added to empty cache
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toHaveLength(1);
      expect(cachedData?.total).toBe(1);
      expect(cachedData?.activeEvents[0]).toEqual(mockSpecialEvent1);
    });
  });

  it("should handle event update when cache is empty", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Simulate event update with no cache
    getStream().send({ event: "event:update", data: mockSpecialEventUpdated });

    // Should return empty state
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toEqual([]);
      expect(cachedData?.total).toBe(0);
    });
  });

  it("should handle event deletion when cache is empty", async () => {
    const { result } = renderHook(() => useSpecialEventsSSE(), { wrapper });

    await waitFor(() => {
      expect(result.current.status.isConnected).toBe(true);
    });

    // Simulate event deletion with no cache
    getStream().send({ event: "event:delete", data: { id: "evt-999" } });

    // Should return empty state
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<{
        activeEvents: SpecialEvent[];
        total: number;
      }>(["special-events"]);

      expect(cachedData?.activeEvents).toEqual([]);
      expect(cachedData?.total).toBe(0);
    });
  });
});
