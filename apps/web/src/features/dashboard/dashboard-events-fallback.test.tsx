import { act, fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  API_URL,
  mockActiveEvents,
  renderWithQueryClient,
  setupDashboardTests,
} from "@/test/dashboard";
import {
  mockSpecialEvent1 as criticalEvent,
  mockSpecialEvent2 as highPriorityEvent,
} from "@/test/fixtures/specialEvents";
import { worker } from "@/test/mocks/browser";
import { mockEventStream } from "@/test/mocks/event-stream";
import type { SpecialEvent } from "@/types/special-events";

import { Dashboard } from "./dashboard";

const activeEventsRequested = vi.fn();

const renderDashboard = () =>
  renderWithQueryClient(
    <Dashboard data={undefined} isLoading={false} error={null} />
  );

// `findByText` doesn't work with fake timers. Each attempt has its own `act`,
// because React only renders state updates when `act` ends.
const findByText = (text: string) =>
  vi.waitFor(async () => {
    await act(() => vi.advanceTimersByTimeAsync(0));
    return screen.getByText(text);
  });

const waitForFallback = () => act(() => vi.advanceTimersByTimeAsync(5_000));

describe("Dashboard special events", () => {
  setupDashboardTests();

  beforeEach(() => {
    vi.useFakeTimers();
    // Counts the requests and leaves the response to the next handler
    worker.use(
      http.get(`${API_URL}/api/events/active`, () => activeEventsRequested())
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    activeEventsRequested.mockReset();
  });

  it("come from the stream alone on a normal load", async () => {
    mockActiveEvents([criticalEvent]);
    renderDashboard();
    await findByText(criticalEvent.name);

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(activeEventsRequested).not.toHaveBeenCalled();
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
    mockEventStream(API_URL);
    mockActiveEvents([criticalEvent]);
    renderDashboard();
    await findByText("LIVE");
    expect(activeEventsRequested).not.toHaveBeenCalled();

    await waitForFallback();

    await findByText(criticalEvent.name);
  });

  describe("when the API is slower than the stream", () => {
    // Asks the API for the events, and returns a function that answers with them
    const startSlowFallback = async (events: SpecialEvent[]) => {
      const getStream = mockEventStream(API_URL);
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      activeEventsRequested.mockImplementationOnce(async () => {
        await released;
        return HttpResponse.json({
          activeEvents: events,
          total: events.length,
        });
      });
      renderDashboard();
      await findByText("LIVE");
      await waitForFallback();
      await vi.waitFor(() =>
        expect(activeEventsRequested).toHaveBeenCalledOnce()
      );

      const respond = async () => {
        vi.useRealTimers();
        release();
        // Long enough for the response to arrive and render
        await act(() => new Promise((done) => setTimeout(done, 100)));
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
  });
});
