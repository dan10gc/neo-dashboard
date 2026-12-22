import type { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setTimeZone,
} from "@/test/browser-settings";
import {
  mockActiveEvents,
  refetchNeoData,
  renderWithQueryClient,
  setupDashboardTests,
} from "@/test/dashboard";
import { mockSpecialEvent1 } from "@/test/fixtures/specialEvents";
import { worker } from "@/test/mocks/browser";
import { failingNeoFeed, mockNeoFeed } from "@/test/mocks/neo-feed";

import { DashboardRoute } from "./dashboard";

describe("Dashboard dates", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  let requests: ReturnType<typeof mockNeoFeed>["requests"];

  beforeEach(async () => {
    // Wide enough for the bar chart to label every day
    await page.viewport(1280, 900);
    await setLanguage("en-US");
    const feed = mockNeoFeed();
    requests = feed.requests;
    worker.use(feed.handler);
  });

  const renderRoute = async () => {
    const view = renderWithQueryClient(
      <MemoryRouter>
        <DashboardRoute />
      </MemoryRouter>
    );
    await screen.findByRole("table");
    await waitFor(() => expect(chartDates()).not.toHaveLength(0));
    return view;
  };

  const failRefresh = async (queryClient: QueryClient) => {
    worker.use(failingNeoFeed());
    await refetchNeoData(queryClient);
    await screen.findByText(/Couldn't refresh/);
  };

  // Browsers put thin spaces around the dash
  const headerDates = () =>
    screen
      .getByText("Tracking window")
      .nextElementSibling?.textContent.replace(/\s/g, " ");

  const chartDates = () => {
    const barChart = document.querySelector(".recharts-wrapper:has(.recharts-bar)");
    const ticks = barChart?.querySelectorAll(
      ".recharts-xAxis .recharts-cartesian-axis-tick-value"
    );
    return [...(ticks ?? [])].map((tick) => tick.textContent);
  };

  const tableDates = () =>
    within(screen.getByRole("table"))
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell").at(-1)?.textContent);

  it("match the requested dates in the afternoon west of UTC", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T15:42:00-08:00"));

    await renderRoute();

    expect(requests).toEqual([{ start: "2026-12-19", end: "2026-12-25" }]);
    expect(headerDates()).toBe("Dec 19 – 25, 2026 UTC");
    expect(chartDates()).toEqual([
      "Dec 19", "Dec 20", "Dec 21", "Dec 22", "Dec 23", "Dec 24", "Dec 25",
    ]);
    expect(tableDates()).toEqual([
      "Dec 19, 2026", "Dec 20, 2026", "Dec 21, 2026", "Dec 22, 2026",
      "Dec 23, 2026", "Dec 24, 2026", "Dec 25, 2026",
    ]);
  });

  it("match the requested dates in the evening west of UTC", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T16:36:00-08:00"));

    await renderRoute();

    expect(requests).toEqual([{ start: "2026-12-20", end: "2026-12-26" }]);
    expect(headerDates()).toBe("Dec 20 – 26, 2026 UTC");
    expect(chartDates().at(0)).toBe("Dec 20");
    expect(tableDates().at(0)).toBe("Dec 20, 2026");
    // Passes at 02:00 UTC, which is still Dec 19 in Los Angeles
    expect(screen.getByText("December 20, 2026")).toBeInTheDocument();
  });

  it("keep the fetched window when a refresh fails after midnight UTC", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T15:50:00-08:00"));
    const { queryClient } = await renderRoute();

    vi.setSystemTime(new Date("2026-12-19T16:10:00-08:00"));
    await failRefresh(queryClient);

    expect(headerDates()).toBe("Dec 19 – 25, 2026 UTC");
    expect(chartDates().at(0)).toBe("Dec 19");
    expect(tableDates().at(0)).toBe("Dec 19, 2026");
  });

  // At these times, adding 6 local days to a moment near midnight UTC lands on
  // the wrong UTC date, because the clocks change in between
  it.each([
    {
      change: "forward",
      now: "2026-03-07T16:30:00-08:00",
      window: { start: "2026-03-08", end: "2026-03-14" },
      header: "Mar 8 – 14, 2026 UTC",
    },
    {
      change: "back",
      now: "2026-10-31T16:30:00-07:00",
      window: { start: "2026-10-31", end: "2026-11-06" },
      header: "Oct 31 – Nov 6, 2026 UTC",
    },
  ])("cover 7 days when the clocks go $change", async ({ now, window, header }) => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date(now));

    await renderRoute();

    expect(requests).toEqual([window]);
    expect(headerDates()).toBe(header);
    expect(chartDates()).toHaveLength(7);
  });

  it("include the day in the refresh notice after local midnight", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T23:50:00-08:00"));
    const { queryClient } = await renderRoute();

    vi.setSystemTime(new Date("2026-12-19T23:58:00-08:00"));
    await failRefresh(queryClient);
    expect(screen.getByRole("status")).toHaveTextContent(
      /Showing data from 23:50/
    );

    vi.setSystemTime(new Date("2026-12-20T00:20:00-08:00"));
    await failRefresh(queryClient);
    expect(screen.getByRole("status")).toHaveTextContent(
      /Showing data from Dec 19, 23:50/
    );
  });

  it("are written in the browser's language, on the same UTC days", async () => {
    await setTimeZone("America/Los_Angeles");
    await setLanguage("de-DE");
    vi.setSystemTime(new Date("2026-12-19T23:50:00-08:00"));

    const { queryClient } = await renderRoute();
    vi.setSystemTime(new Date("2026-12-20T00:20:00-08:00"));
    await failRefresh(queryClient);

    expect(headerDates()).toBe("20.–26. Dez. 2026 UTC");
    expect(chartDates().at(0)).toBe("20. Dez.");
    expect(tableDates().at(0)).toBe("20. Dez. 2026");
    // The Dec 20 asteroid passed at 02:00 UTC, so the next one is on Dec 21
    expect(screen.getByText("21. Dezember 2026")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /Showing data from 19\. Dez\., 23:50/
    );
  });

  it("add the day to a notice left open past local midnight", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T23:50:00-08:00"));
    const { queryClient } = await renderRoute();

    vi.useFakeTimers({
      now: new Date("2026-12-19T23:58:00-08:00"),
      toFake: ["Date", "setInterval", "clearInterval"],
    });
    await failRefresh(queryClient);
    act(() => vi.advanceTimersByTime(3 * 60_000));

    expect(screen.getByRole("status")).toHaveTextContent(
      /Showing data from Dec 19, 23:50/
    );
  });

  it("use the UTC day for special events", async () => {
    await setTimeZone("America/Los_Angeles");
    vi.setSystemTime(new Date("2026-12-19T15:42:00-08:00"));
    mockActiveEvents([
      { ...mockSpecialEvent1, eventDate: "2026-12-21T00:00:00.000Z" },
    ]);

    await renderRoute();
    await screen.findByText(mockSpecialEvent1.name);
    fireEvent.click(screen.getByRole("button", { name: "Expand details" }));

    expect(screen.getByText("Event Date").parentElement).toHaveTextContent(
      "Dec 21, 2026"
    );
  });
});
