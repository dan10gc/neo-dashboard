import { onlineManager } from "@tanstack/react-query";
import { act, configure, fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { findLowContrastText } from "@/test/contrast";
import {
  mockActiveEvents,
  refetchNeoData,
  renderWithQueryClient,
  setupDashboardTests,
} from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { mockSpecialEvent1, mockSpecialEvent3 } from "@/test/fixtures/specialEvents";
import { worker } from "@/test/mocks/browser";
import { failingNeoFeed, NASA_FEED_URL } from "@/test/mocks/neo-feed";

import App from "./App";

// Loading and drawing the whole app with 40 objects can take longer than the
// default second on a slow machine, such as CI
configure({ asyncUtilTimeout: 10_000 });

const MOBILE = [390, 844] as const;
const DESKTOP = [1280, 900] as const;

const renderApp = (path = "/") =>
  renderWithQueryClient(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );

const renderLoadedDashboard = async () => {
  const view = renderApp();
  await screen.findByText("Asteroid Catalog");
  await screen.findByText("Size vs Velocity Distribution");
  await act(() => vi.dynamicImportSettled());
  return view;
};

describe("App appearance", () => {
  setupDashboardTests();

  beforeEach(() => {
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(async () => {
    onlineManager.setOnline(true);
    await page.viewport(414, 896);
  });

  describe("text contrast is at least 4.5:1", () => {
    it("on the dashboard, with an event and Sky Watch", async () => {
      vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
      mockActiveEvents([mockSpecialEvent1]);
      await page.viewport(...DESKTOP);
      await renderLoadedDashboard();
      fireEvent.click(await screen.findByLabelText("Expand details"));

      expect(findLowContrastText()).toEqual([]);

      fireEvent.click(screen.getByText("See What's Visible"));
      await screen.findByText("Observable Asteroids Tonight");
      expect(findLowContrastText()).toEqual([]);
    });

    it("on the banner for a potentially hazardous event", async () => {
      mockActiveEvents([mockSpecialEvent3]);
      await renderLoadedDashboard();
      fireEvent.click(await screen.findByLabelText("Expand details"));
      expect(screen.getByText("Potentially hazardous")).toBeVisible();

      expect(findLowContrastText()).toEqual([]);
    });

    it("on the alert levels page, with every section open", async () => {
      renderApp("/close-approach-info");
      await screen.findByText("Understanding Close Approach Alerts");
      for (const section of screen.getAllByRole("button", { expanded: false })) {
        fireEvent.click(section);
      }

      expect(findLowContrastText()).toEqual([]);
    });

    it("on the error screen", async () => {
      worker.use(failingNeoFeed());
      renderApp();
      await screen.findByText("Data Fetch Failed");

      expect(findLowContrastText()).toEqual([]);
    });

    it('on the "no data" screen', async () => {
      // The request waits for a connection, so there is no data and no error
      onlineManager.setOnline(false);
      renderApp();
      await screen.findByText("No Data Available");

      expect(findLowContrastText()).toEqual([]);
    });

    it("on the refresh notice", async () => {
      const { queryClient } = await renderLoadedDashboard();
      worker.use(failingNeoFeed());
      await refetchNeoData(queryClient);
      await screen.findByText(/Couldn't refresh/);

      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("puts the stats beside the alert card on desktop and below it on mobile", async () => {
    const top = (text: string) =>
      screen.getByText(text).getBoundingClientRect().top;

    await page.viewport(...DESKTOP);
    await renderLoadedDashboard();
    expect(top("Quick Surveillance Stats")).toBeLessThan(top("Close Approaches"));

    await act(() => page.viewport(...MOBILE));
    expect(top("Quick Surveillance Stats")).toBeGreaterThan(top("Close Approaches"));
    expect(document.documentElement.scrollWidth).toBe(MOBILE[0]);
  });
});
