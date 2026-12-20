import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  mockActiveEvents,
  renderWithQueryClient,
  setupDashboardTests,
} from "@/test/dashboard";
import {
  mockSpecialEvent1,
  mockSpecialEvent2,
  mockSpecialEvent3,
} from "@/test/fixtures/specialEvents";
import type { SpecialEvent } from "@/types/special-events";

import { Dashboard } from "./dashboard";

const criticalEvent = mockSpecialEvent1;
const highPriorityEvent = mockSpecialEvent2;
const laterCriticalEvent = mockSpecialEvent3;

describe("Dashboard special event banner", () => {
  const { getEventSource } = setupDashboardTests();

  const renderDashboard = (activeEvents: SpecialEvent[]) => {
    mockActiveEvents(activeEvents);
    return renderWithQueryClient(
      <Dashboard data={undefined} isLoading={false} error={null} />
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

      act(() => getEventSource().simulateEvent("event:new", laterEvent));

      expect(await screen.findByText(laterEvent.name)).toBeInTheDocument();
      expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    }
  );

  it("keeps a dismissed event hidden when it is updated", async () => {
    renderDashboard([criticalEvent, highPriorityEvent]);
    await screen.findByText(criticalEvent.name);
    dismissBanner();

    act(() => {
      getEventSource().simulateEvent("event:update", {
        ...criticalEvent,
        name: "Oumuamua (updated)",
      });
      // Renamed too, so the test can tell when the updates have rendered
      getEventSource().simulateEvent("event:update", {
        ...highPriorityEvent,
        name: "NEOWISE (updated)",
      });
    });

    expect(await screen.findByText("NEOWISE (updated)")).toBeInTheDocument();
    expect(screen.queryByText("Oumuamua (updated)")).not.toBeInTheDocument();
  });
});
