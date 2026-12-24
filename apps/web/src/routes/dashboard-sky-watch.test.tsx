import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { resetBrowserSettingsAfterEach } from "@/test/browser-settings";
import { setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";

const LOCATION_KEY = "neo-dashboard-observer-location";
const NEW_YORK = { latitude: 40.7128, longitude: -74.006 };
const NEW_YORK_TEXT = "40.7128°N, 74.0060°W";

const TITLE = "What can I see tonight?";
const INTRO =
  "See which of this week's asteroids are above your horizon after dark. Your location stays in this browser.";
const DENIED =
  "Location access is blocked. Allow it in your browser's site settings, then try again.";
const FAILED = "We couldn't get your location. Try again.";

/** Holds the browser's answer until the test gives one, as its prompt does */
const mockGeolocation = () => {
  let succeed: PositionCallback = () => {};
  let fail: PositionErrorCallback = () => {};
  const request = vi
    .spyOn(navigator.geolocation, "getCurrentPosition")
    .mockImplementation((onSuccess, onError) => {
      succeed = onSuccess;
      fail = onError!;
    });
  const failWith = (code: number) =>
    act(async () => fail({ code, message: "" } as GeolocationPositionError));

  return {
    request,
    allow: () =>
      act(async () => succeed({ coords: NEW_YORK } as GeolocationPosition)),
    deny: () => failWith(GeolocationPositionError.PERMISSION_DENIED),
    timeOut: () => failWith(GeolocationPositionError.TIMEOUT),
  };
};

/** Renders the dashboard on the evening of Dec 21, 2026 in New York. */
const renderAtNight = async () => {
  vi.useFakeTimers({ now: new Date("2026-12-22T01:00:00Z"), toFake: ["Date"] });
  renderApp();
  return findCard();
};

/** The loading placeholder has the same title, but no button */
const findCard = () =>
  waitFor(() => {
    const card = screen
      .getByRole("heading", { name: TITLE })
      .closest<HTMLElement>("[data-slot=card]")!;
    within(card).getByRole("button");
    return card;
  });

const locationButton = (card: HTMLElement) =>
  within(card).getByRole("button", { name: "Use my location" });

describe("Dashboard Sky Watch card", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(() => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(async () => {
    localStorage.clear();
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  describe("without a location", () => {
    it("has one button, which asks for the location", async () => {
      const { request } = mockGeolocation();
      const card = await renderAtNight();
      expect(within(card).getByText(INTRO)).toBeVisible();
      expect(within(card).getAllByRole("button")).toEqual([
        locationButton(card),
      ]);

      fireEvent.click(locationButton(card));

      expect(request).toHaveBeenCalledOnce();
    });

    it("waits for an answer without asking twice", async () => {
      const { request } = mockGeolocation();
      const card = await renderAtNight();
      const button = locationButton(card);

      fireEvent.click(button);

      expect(button).toHaveAccessibleName("Getting your location…");
      expect(button).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(button);
      expect(request).toHaveBeenCalledOnce();
    });

    it("shows what is visible once access is allowed", async () => {
      const { allow } = mockGeolocation();
      const card = await renderAtNight();
      locationButton(card).focus();
      fireEvent.click(locationButton(card));

      await allow();

      expect(within(card).getByText(NEW_YORK_TEXT)).toBeVisible();
      expect(
        within(card).getByRole("button", { name: "View Observable Objects" })
      ).toHaveFocus();
      expect(within(card).queryByText(INTRO)).not.toBeInTheDocument();
    });

    it.each([
      { reason: "is denied", answer: "deny", message: DENIED },
      { reason: "fails", answer: "timeOut", message: FAILED },
    ] as const)("says what to do when access $reason", async ({ answer, message }) => {
      const geolocation = mockGeolocation();
      const card = await renderAtNight();
      // Screen readers only announce changes to a region that already exists
      const status = within(card).getByRole("status");
      expect(status).toBeEmptyDOMElement();
      fireEvent.click(locationButton(card));

      await geolocation[answer]();

      expect(status).toHaveTextContent(message);
      expect(within(card).queryByText(INTRO)).not.toBeInTheDocument();

      fireEvent.click(locationButton(card));
      expect(geolocation.request).toHaveBeenCalledTimes(2);
      await geolocation.allow();
      expect(within(card).getByText(NEW_YORK_TEXT)).toBeVisible();
    });
  });

  describe("with a location", () => {
    beforeEach(() => {
      localStorage.setItem(LOCATION_KEY, JSON.stringify(NEW_YORK));
    });

    const openPanel = async () => {
      const card = await renderAtNight();
      fireEvent.click(
        within(card).getByRole("button", { name: "View Observable Objects" })
      );
      return screen.findByRole("dialog", { name: "Sky Watch" });
    };

    it("marks PHAs by shape and text in the panel", async () => {
      const panel = await openPanel();

      const heading = (name: string) =>
        within(panel).getByRole("heading", { name: new RegExp(name) });
      expect(heading("2019 YZ3")).toHaveTextContent("◆ PHA");
      expect(heading("2020 AZ1")).not.toHaveTextContent("PHA");
    });

    it("gives miss distances in LD, with AU on desktop only", async () => {
      await page.viewport(...DESKTOP);
      const panel = await openPanel();

      // (2020 AZ1), the closest object of the week
      expect(within(panel).getByText("22.3 LD")).toBeVisible();
      const au = within(panel).getByText("0.0573 AU");
      expect(au).toBeVisible();

      await act(() => page.viewport(...MOBILE));
      expect(au).not.toBeVisible();
    });

    it("closes the panel when the location is cleared", async () => {
      const panel = await openPanel();

      fireEvent.click(
        within(panel).getByRole("button", { name: "Clear location" })
      );

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      const card = await findCard();
      expect(within(card).getByText(INTRO)).toBeVisible();
      await waitFor(() => expect(locationButton(card)).toHaveFocus());
    });

    it("keeps the panel closed when a location is set again", async () => {
      const { allow } = mockGeolocation();
      const panel = await openPanel();
      fireEvent.click(
        within(panel).getByRole("button", { name: "Clear location" })
      );

      fireEvent.click(locationButton(await findCard()));
      await allow();

      expect(screen.getByText(NEW_YORK_TEXT)).toBeVisible();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("returns the focus to the card when the panel is closed", async () => {
      const panel = await openPanel();

      fireEvent.click(within(panel).getByRole("button", { name: "Close" }));

      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "View Observable Objects" })
        ).toHaveFocus()
      );
    });

    it("keeps the coordinates out of session recordings", async () => {
      await openPanel();

      const coordinates = screen.getAllByText(NEW_YORK_TEXT);

      expect(coordinates).toHaveLength(2);
      for (const element of coordinates) {
        expect(element.closest(".ph-no-capture")).not.toBeNull();
      }
    });
  });

  it.each([
    { state: "without a location", location: null },
    { state: "with a location", location: NEW_YORK },
  ])("has a placeholder of the same size $state", async ({ location }) => {
    if (location) localStorage.setItem(LOCATION_KEY, JSON.stringify(location));
    let respond = () => {};
    const responded = new Promise<void>((resolve) => {
      respond = resolve;
    });
    worker.use(
      http.get(NASA_FEED_URL, async () => {
        await responded;
        return HttpResponse.json(mockNeoWeekResponse);
      })
    );
    await page.viewport(...MOBILE);
    // 1pm in New York, so nothing is visible
    vi.useFakeTimers({
      now: new Date("2026-12-21T18:00:00Z"),
      toFake: ["Date"],
    });
    renderApp();
    const { width, height } = (
      await screen.findByTestId("sky-watch-skeleton")
    ).getBoundingClientRect();

    respond();
    const card = await findCard();

    // The card can take a moment to slide in
    await waitFor(() => {
      const rect = card.getBoundingClientRect();
      expect(rect.width).toBeCloseTo(width, 0);
      expect(rect.height).toBeCloseTo(height, 0);
    });
  });
});
