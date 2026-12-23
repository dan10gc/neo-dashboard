import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  mockActiveEvents,
  renderDashboard,
  setupDashboardTests,
} from "@/test/dashboard";
import {
  mockSpecialEvent1,
  mockSpecialEvent2,
  mockSpecialEvent3,
} from "@/test/fixtures/specialEvents";
import type { SpecialEvent } from "@/types/special-events";

const criticalEvent = mockSpecialEvent1;
const highPriorityEvent = mockSpecialEvent2;
const laterCriticalEvent = mockSpecialEvent3;

describe("Dashboard special event banner", () => {
  const { getStream } = setupDashboardTests();

  const renderWithEvents = (activeEvents: SpecialEvent[]) => {
    mockActiveEvents(activeEvents);
    renderDashboard();
  };

  const dismissBanner = () =>
    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss notification" })
    );

  it("shows the next active event after the top one is dismissed", async () => {
    renderWithEvents([criticalEvent, highPriorityEvent]);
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
      renderWithEvents([criticalEvent]);
      await screen.findByText(criticalEvent.name);
      dismissBanner();

      getStream().send({ event: "event:new", data: laterEvent });

      expect(await screen.findByText(laterEvent.name)).toBeInTheDocument();
      expect(screen.queryByText(criticalEvent.name)).not.toBeInTheDocument();
    }
  );

  it("calls a PHA event potentially hazardous", async () => {
    renderWithEvents([laterCriticalEvent]);
    const title = await screen.findByText(laterCriticalEvent.name);

    // The approaches per day chart's legend has the same words
    expect(
      within(title.parentElement!).getByText("Potentially hazardous")
    ).toBeInTheDocument();
    expect(screen.queryByText(/^hazardous$/i)).not.toBeInTheDocument();
  });

  it("keeps a dismissed event hidden when it is updated", async () => {
    renderWithEvents([criticalEvent, highPriorityEvent]);
    await screen.findByText(criticalEvent.name);
    dismissBanner();

    getStream().send({
      event: "event:update",
      data: { ...criticalEvent, name: "Oumuamua (updated)" },
    });
    // Renamed too, so the test can tell when the updates have rendered
    getStream().send({
      event: "event:update",
      data: { ...highPriorityEvent, name: "NEOWISE (updated)" },
    });

    expect(await screen.findByText("NEOWISE (updated)")).toBeInTheDocument();
    expect(screen.queryByText("Oumuamua (updated)")).not.toBeInTheDocument();
  });
});
