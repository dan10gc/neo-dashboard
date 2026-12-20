import { sse } from "msw";

import type { SpecialEvent } from "@/types/special-events";

import { worker } from "./browser";

type SpecialEventStream = {
  connected: Record<string, never>;
  "event:batch": SpecialEvent[];
  "event:new": SpecialEvent;
  "event:update": SpecialEvent;
  "event:delete": { id: string };
};

type StreamClient = Parameters<
  Parameters<typeof sse<SpecialEventStream>>[1]
>[0]["client"];

/**
 * Serves the special events stream through MSW. Returns a function that gets
 * the server's side of the latest connection.
 *
 * The real server sends the active events as soon as a client connects, which
 * `getInitialBatch` provides. Without it the stream opens but stays silent, as
 * it does when the server can't read its database.
 */
export function mockEventStream(
  apiUrl: string,
  getInitialBatch?: () => SpecialEvent[]
) {
  let client: StreamClient | undefined;

  worker.use(
    sse<SpecialEventStream>(`${apiUrl}/api/events/stream`, (stream) => {
      client = stream.client;
      if (getInitialBatch) {
        client.send({ event: "event:batch", data: getInitialBatch() });
      }
    })
  );

  return () => {
    if (!client) throw new Error("The event stream hasn't connected");
    return client;
  };
}
