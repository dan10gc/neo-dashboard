import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, renderApp } from "@/test/app";
import { findLowContrastText } from "@/test/contrast";
import {
  mockActiveEvents,
  refetchNeoData,
  setupDashboardTests,
} from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { mockSpecialEvent1, mockSpecialEvent3 } from "@/test/fixtures/specialEvents";
import { worker } from "@/test/mocks/browser";
import { failingNeoFeed, NASA_FEED_URL } from "@/test/mocks/neo-feed";

const renderLoadedDashboard = async () => {
  const view = renderApp();
  await screen.findByText("Close approaches");
  await screen.findByText("Size vs. speed");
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
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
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
    });

    it("on the Sky Watch card when access is denied", async () => {
      vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
      vi.spyOn(navigator.geolocation, "getCurrentPosition").mockImplementation(
        (_, onError) =>
          onError!({
            code: GeolocationPositionError.PERMISSION_DENIED,
          } as GeolocationPositionError)
      );
      await renderLoadedDashboard();
      fireEvent.click(await screen.findByText("Use my location"));
      await screen.findByText(/Location access is blocked/);

      expect(findLowContrastText()).toEqual([]);
    });

    it("on the Sky Watch card and panel with a location", async () => {
      vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
      localStorage.setItem(
        "neo-dashboard-observer-location",
        JSON.stringify({ latitude: 40.7128, longitude: -74.006 })
      );
      // Evening in New York
      vi.useFakeTimers({
        now: new Date("2026-12-22T01:00:00Z"),
        toFake: ["Date"],
      });
      await renderLoadedDashboard();
      const viewObjects = await screen.findByText("View Observable Objects");
      expect(findLowContrastText()).toEqual([]);

      fireEvent.click(viewObjects);
      await screen.findByText("Observable asteroids tonight");
      expect(findLowContrastText()).toEqual([]);
    });

    it("on the banner for a potentially hazardous event", async () => {
      mockActiveEvents([mockSpecialEvent3]);
      await renderLoadedDashboard();
      fireEvent.click(await screen.findByLabelText("Expand details"));
      const title = screen.getByRole("heading", {
        name: mockSpecialEvent3.name,
      });
      // The approaches per day chart's legend has the same words
      const badge = within(title.parentElement!).getByText(
        "Potentially hazardous"
      );
      // The banner can take a moment to slide in
      await waitFor(() => expect(badge).toBeVisible());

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
});
