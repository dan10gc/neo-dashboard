import { useQueryClient } from "@tanstack/react-query";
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

const fetchActiveEvents = async (): Promise<ActiveEvents> => {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL}/api/events/active`
  );
  if (!response.ok) throw new Error("Failed to fetch events");
  return response.json();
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

    // Until the stream's batch or the API has provided the active events
    let fallbackNeeded = true;
    let fallbackLoading = false;
    let liveChanges = 0;

    const loadFallback = async () => {
      if (fallbackLoading) return;
      fallbackLoading = true;
      try {
        while (fallbackNeeded) {
          const changesBefore = liveChanges;
          const events = await queryClient.fetchQuery({
            queryKey: ["special-events-fallback"],
            queryFn: fetchActiveEvents,
            gcTime: 0,
          });
          // The response may predate a change that arrived meanwhile: ask again
          if (liveChanges !== changesBefore) continue;
          if (fallbackNeeded) {
            queryClient.setQueryData(["special-events"], events);
            fallbackNeeded = false;
          }
        }
      } catch {
        // The next connection error tries again
      } finally {
        fallbackLoading = false;
      }
    };

    const batchTimeout = setTimeout(loadFallback, BATCH_TIMEOUT_MS);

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
      void loadFallback();
    };

    //listed for connected event
    eventSource.addEventListener("connected", () => {
      // Connection established
    });

    // listen for initial batch of events
    eventSource.addEventListener("event:batch", (event: MessageEvent) => {
      const events = JSON.parse(event.data);
      fallbackNeeded = false;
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
      liveChanges += 1;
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
      liveChanges += 1;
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
      liveChanges += 1;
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
      fallbackNeeded = false;
      clearTimeout(batchTimeout);
      eventSource.close();
      // console.log("🔌 SSE connection closed.");
    };
    //   queryClient.invalidateQueries({ queryKey
  }, [queryClient]);

  return { status };
};
