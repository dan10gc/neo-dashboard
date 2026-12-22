import { act, fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  API_URL,
  mockActiveEvents,
  renderDashboard,
  setupDashboardTests,
} from "@/test/dashboard";
import {
  mockSpecialEvent1 as criticalEvent,
  mockSpecialEvent2 as highPriorityEvent,
} from "@/test/fixtures/specialEvents";
import { worker } from "@/test/mocks/browser";
import { mockEventStream } from "@/test/mocks/event-stream";
import type { SpecialEvent } from "@/types/special-events";

// Handles requests for the active events. It counts them, and leaves the response
// to the default handler unless a test gives it one.
const activeEventsHandler = vi.fn();

// `findByText` doesn't work with fake timers. Each attempt has its own `act`,
// because React only renders state updates when `act` ends.
const findByText = (text: string) =>
  vi.waitFor(async () => {
    await act(() => vi.advanceTimersByTimeAsync(0));
    return screen.getByText(text);
  });

// Fake timers don't hold back the network, so give messages real time to arrive
// when nothing on screen shows that they have
const realSetTimeout = window.setTimeout.bind(window);
const waitForNetwork = () =>
  act(() => new Promise((done) => realSetTimeout(done, 100)));

// For a silent stream, which changes nothing on screen when it connects
const waitForConnection = async (getStream: () => unknown) => {
  await vi.waitFor(getStream);
  await waitForNetwork();
};

const waitForFallback = () => act(() => vi.advanceTimersByTimeAsync(5_000));

describe("Dashboard special events", () => {
  setupDashboardTests();

  beforeEach(() => {
    vi.useFakeTimers();
    worker.use(
      http.get(`${API_URL}/api/events/active`, () => activeEventsHandler())
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    activeEventsHandler.mockReset();
  });

  it("come from the stream alone on a normal load", async () => {
    mockActiveEvents([criticalEvent]);
    renderDashboard();
    await findByText(criticalEvent.name);

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(activeEventsHandler).not.toHaveBeenCalled();
  });

  it("load from the API when the stream is unavailable", async () => {
    worker.use(
      http.get(`${API_URL}/api/events/stream`, () => HttpResponse.error())
    );
    mockActiveEvents([criticalEvent]);
    renderDashboard();

    await findByText(criticalEvent.name);
  });

  it("load from the API when the stream connects but sends nothing", async () => {
    const getStream = mockEventStream(API_URL);
    mockActiveEvents([criticalEvent]);
    renderDashboard();
    await waitForConnection(getStream);
    expect(activeEventsHandler).not.toHaveBeenCalled();

    await waitForFallback();

    await findByText(criticalEvent.name);
  });

  it.each([
    {
      stream: "is refused for good",
      // Unlike a network error, an HTTP error makes the browser stop reconnecting
      mockStream: () =>
        worker.use(
          http.get(
            `${API_URL}/api/events/stream`,
            () => new HttpResponse(null, { status: 503 })
          )
        ),
    },
    {
      stream: "connects but sends nothing",
      mockStream: () => mockEventStream(API_URL),
    },
  ])(
    "load once the API recovers when the stream $stream",
    async ({ mockStream }) => {
      mockStream();
      mockActiveEvents([criticalEvent]);
      activeEventsHandler.mockImplementation(
        () => new HttpResponse(null, { status: 500 })
      );
      renderDashboard();
      await waitForFallback();
      await vi.waitFor(() => expect(activeEventsHandler).toHaveBeenCalled());

      await waitForNetwork();

      activeEventsHandler.mockReset();
      await act(() => vi.advanceTimersByTimeAsync(60_000));

      await findByText(criticalEvent.name);
    }
  );

  describe("when the API is slower than the stream", () => {
    // Asks the API for the events, and returns a function that answers with them
    const startSlowFallback = async (events: SpecialEvent[]) => {
      const getStream = mockEventStream(API_URL);
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      activeEventsHandler.mockImplementationOnce(async () => {
        await released;
        return HttpResponse.json({
          activeEvents: events,
          total: events.length,
        });
      });
      renderDashboard();
      await waitForConnection(getStream);
      await waitForFallback();
      await vi.waitFor(() =>
        expect(activeEventsHandler).toHaveBeenCalledOnce()
      );

      const respond = async () => {
        vi.useRealTimers();
        release();
        await waitForNetwork();
      };
      return { stream: getStream(), respond };
    };

    it("keep the stream's batch", async () => {
      const { stream, respond } = await startSlowFallback([criticalEvent]);
      stream.send({ event: "event:batch", data: [highPriorityEvent] });
      await findByText(highPriorityEvent.name);

      await respond();

      expect(screen.getByText(highPriorityEvent.name)).toBeInTheDocument();
      expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    });

    it("keep a live change and still load the other events", async () => {
      const { stream, respond } = await startSlowFallback([]);
      stream.send({ event: "event:new", data: highPriorityEvent });
      await findByText(highPriorityEvent.name);
      // What the API returns once it has the new event
      mockActiveEvents([criticalEvent, highPriorityEvent]);

      await respond();

      expect(screen.getByText(criticalEvent.name)).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: "Dismiss notification" })
      );
      expect(screen.getByText(highPriorityEvent.name)).toBeInTheDocument();
    });

    it("ask again after an update", async () => {
      const { stream, respond } = await startSlowFallback([criticalEvent]);
      const updated = { ...criticalEvent, name: "Oumuamua (updated)" };
      stream.send({ event: "event:update", data: updated });
      await waitForNetwork();
      mockActiveEvents([updated]);

      await respond();

      expect(screen.getByText(updated.name)).toBeInTheDocument();
    });

    it("ask again after a deletion", async () => {
      const { stream, respond } = await startSlowFallback([criticalEvent]);
      stream.send({ event: "event:delete", data: { id: criticalEvent.id } });
      await waitForNetwork();
      mockActiveEvents([highPriorityEvent]);

      await respond();

      expect(screen.getByText(highPriorityEvent.name)).toBeInTheDocument();
      expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    });
  });
});
