import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { SpecialEvent } from "@/types/special-events";

interface ConnectionStatus {
  isConnected: boolean;
  reconnectAttempts: number;
}

export interface ActiveEvents {
  activeEvents: SpecialEvent[];
  total: number;
}

// How long to wait for the stream's initial batch before asking the API
const BATCH_TIMEOUT_MS = 5_000;

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 60_000;

const FALLBACK_KEY = ["special-events-fallback"];

const fetchActiveEvents = async ({
  signal,
}: {
  signal: AbortSignal;
}): Promise<ActiveEvents> => {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL}/api/events/active`,
    { signal }
  );
  if (!response.ok) throw new Error("Failed to fetch events");
  return response.json();
};

/**
 * Loads the active events from the API into the query cache, for when the
 * stream doesn't deliver its initial batch. Retries until it succeeds or is
 * cancelled, because a refused or silent stream may never signal again.
 */
const createEventsFallback = (queryClient: QueryClient) => {
  let started = false;
  let cancelled = false;
  let liveChanges = 0;
  let retryDelay = FIRST_RETRY_MS;
  let retryTimeout: ReturnType<typeof setTimeout> | undefined;

  const load = async (): Promise<void> => {
    const changesBefore = liveChanges;
    try {
      const events = await queryClient.fetchQuery({
        queryKey: FALLBACK_KEY,
        queryFn: fetchActiveEvents,
        gcTime: 0,
      });
      if (cancelled) return;
      // The response may predate a change that arrived meanwhile: ask again
      if (liveChanges !== changesBefore) return load();
      queryClient.setQueryData(["special-events"], events);
    } catch {
      if (cancelled) return;
      retryTimeout = setTimeout(load, retryDelay);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    }
  };

  return {
    /** Does nothing if it has already started or been cancelled. */
    start: () => {
      if (started || cancelled) return;
      started = true;
      void load();
    },
    /** Call when the stream changes an event, so an older response is dropped. */
    noteLiveChange: () => {
      liveChanges += 1;
    },
    cancel: () => {
      cancelled = true;
      clearTimeout(retryTimeout);
      void queryClient.cancelQueries({ queryKey: FALLBACK_KEY });
    },
  };
};

/**
 * Keeps the special events in the query cache up to date from the SSE stream.
 * Only asks the API for them if the stream doesn't deliver its initial batch.
 */
export const useSpecialEventsSSE = () => {
  // Implementation for connecting to the SSE endpoint for special events
  const [status, setStatus] = useState<ConnectionStatus>({
    isConnected: false,
    reconnectAttempts: 0,
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL;
    const eventSource = new EventSource(`${apiUrl}/api/events/stream`);

    const fallback = createEventsFallback(queryClient);
    const batchTimeout = setTimeout(fallback.start, BATCH_TIMEOUT_MS);

    //connection opened
    eventSource.onopen = () => {
      // console.log("🔌 SSE connection opened.");
      setStatus((prev) => ({
        ...prev,
        isConnected: true,
        reconnectAttempts: 0,
      }));
    };

    // connection error
    eventSource.onerror = () => {
      // console.error("❌ SSE connection error.");
      setStatus((prev) => ({
        ...prev,
        isConnected: false,
        reconnectAttempts: prev.reconnectAttempts + 1,
      }));
      fallback.start();
    };

    //listed for connected event
    eventSource.addEventListener("connected", () => {
      // Connection established
    });

    // listen for initial batch of events
    eventSource.addEventListener("event:batch", (event: MessageEvent) => {
      const events = JSON.parse(event.data);
      fallback.cancel();
      // console.log(
      //   `📥 Initial batch of ${events.length} special events received via SSE.`
      // );

      // populate cache with correct format
      queryClient.setQueryData(["special-events"], {
        activeEvents: events,
        total: events.length,
      });
    });

    // listen for new events
    eventSource.addEventListener("event:new", (event: MessageEvent) => {
      const newEvent = JSON.parse(event.data);
      fallback.noteLiveChange();
      // console.log("🆕 New special event received via SSE:", newEvent);

      //   // Show browser notification if supported
      //   if (event.priority === 'critical' && 'Notification' in window && Notification.permission === 'granted') {
      //     new Notification('New Space Event!', {
      //       body: event.name,
      //       icon: '/favicon.ico',
      //     });
      //   }
      // add to cache
      queryClient.setQueryData(
        ["special-events"],
        (oldData: ActiveEvents | undefined) => {
          const events = [newEvent, ...(oldData?.activeEvents || [])];
          return { activeEvents: events, total: events.length };
        }
      );
      //   queryClient.invalidateQueries({ queryKey: ["special-events"] });
    });

    // listen for event updates
    eventSource.addEventListener("event:update", (event: MessageEvent) => {
      const updatedEvent = JSON.parse(event.data);
      fallback.noteLiveChange();
      // console.log("✏️ Special event update received via SSE:", updatedEvent);

      // update cache
      queryClient.setQueryData(
        ["special-events"],
        (oldData: ActiveEvents | undefined) => {
          if (!oldData) return { activeEvents: [], total: 0 };
          const events = oldData.activeEvents.map((evt) =>
            evt.id === updatedEvent.id ? updatedEvent : evt
          );
          return { activeEvents: events, total: events.length };
        }
      );
      //   queryClient.invalidateQueries({ queryKey: ["special-events"] });
    });

    // listen for event deletions
    eventSource.addEventListener("event:delete", (event: MessageEvent) => {
      const deletedData = JSON.parse(event.data);
      fallback.noteLiveChange();
      // console.log("🗑️ Special event deletion received via SSE:", deletedData);

      // remove from cache
      queryClient.setQueryData(
        ["special-events"],
        (oldData: ActiveEvents | undefined) => {
          if (!oldData) return { activeEvents: [], total: 0 };
          const events = oldData.activeEvents.filter((evt) => evt.id !== deletedData.id);
          return { activeEvents: events, total: events.length };
        }
      );
    });

    return () => {
      fallback.cancel();
      clearTimeout(batchTimeout);
      eventSource.close();
      // console.log("🔌 SSE connection closed.");
    };
    //   queryClient.invalidateQueries({ queryKey
  }, [queryClient]);

  return { status };
};
