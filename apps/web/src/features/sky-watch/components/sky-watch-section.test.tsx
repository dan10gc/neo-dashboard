import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  type SkyWatchAsteroid,
  getSkyWatchAsteroids,
} from "@/lib/transformers/transformers";
import { DESKTOP, MOBILE } from "@/test/app";
import { resetBrowserSettingsAfterEach } from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { act } from "@/test/events";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { box, find } from "@/test/locators";

import { SkyWatchSection } from "./sky-watch-section";
import { SkyWatchSkeleton } from "./sky-watch-skeleton";

// Sky Watch is not on the page until its own release, so it's tested by itself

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
    act(async () => {
      fail({ code, message: "" } as GeolocationPositionError);
      await Promise.resolve();
    });

  return {
    request,
    allow: () =>
      act(async () => {
        succeed({ coords: NEW_YORK } as GeolocationPosition);
        await Promise.resolve();
      }),
    deny: () => failWith(GeolocationPositionError.PERMISSION_DENIED),
    timeOut: () => failWith(GeolocationPositionError.TIMEOUT),
  };
};

const week = getSkyWatchAsteroids(mockNeoWeekResponse);

/** Renders the card on the evening of Dec 21, 2026 in New York. */
const renderAtNight = async () => {
  vi.useFakeTimers({ now: new Date("2026-12-22T01:00:00Z"), toFake: ["Date"] });
  await render(<SkyWatchSection asteroids={week} />);
  return findCard();
};

const findCard = async () => {
  const card = page
    .getByCss("[data-slot=card]")
    .filter({ has: page.getByRole("heading", { name: TITLE }) });
  await find(card.getByRole("button"));
  return card;
};

const locationButton = (card: Locator) =>
  card.getByRole("button", { name: "Use my location" });

describe("Sky Watch section", () => {
  resetBrowserSettingsAfterEach();

  afterEach(async () => {
    localStorage.clear();
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  describe("without a location", () => {
    it("has one button, which asks for the location", async () => {
      const { request } = mockGeolocation();
      const card = await renderAtNight();
      await expect.element(card.getByText(INTRO)).toBeVisible();
      await expect.element(card.getByRole("button")).toHaveLength(1);

      await userEvent.click(locationButton(card));

      expect(request).toHaveBeenCalledOnce();
    });

    it("waits for an answer without asking twice", async () => {
      const { request } = mockGeolocation();
      const card = await renderAtNight();
      const button = card.getByRole("button");

      await userEvent.click(locationButton(card));

      await expect
        .element(button)
        .toHaveAccessibleName("Getting your location…");
      await expect.element(button).toHaveAttribute("aria-disabled", "true");
      // Without `force`, this waits until the button is enabled
      await userEvent.click(button, { force: true });
      expect(request).toHaveBeenCalledOnce();
    });

    it("shows what is visible once access is allowed", async () => {
      const { allow } = mockGeolocation();
      const card = await renderAtNight();
      locationButton(card).element().focus();
      await userEvent.click(locationButton(card));

      await allow();

      await expect.element(card.getByText(NEW_YORK_TEXT)).toBeVisible();
      await expect
        .element(card.getByRole("button", { name: "View Observable Objects" }))
        .toHaveFocus();
      await expect.element(card.getByText(INTRO)).not.toBeInTheDocument();
    });

    it.each([
      { reason: "is denied", answer: "deny", message: DENIED },
      { reason: "fails", answer: "timeOut", message: FAILED },
    ] as const)(
      "says what to do when access $reason",
      async ({ answer, message }) => {
        const geolocation = mockGeolocation();
        const card = await renderAtNight();
        // Screen readers only announce changes to a region that already exists
        const status = card.getByRole("status");
        await expect.element(status).toBeEmptyDOMElement();
        await userEvent.click(locationButton(card));

      await geolocation[answer]();

        await expect.element(status).toHaveTextContent(message);
        await expect.element(card.getByText(INTRO)).not.toBeInTheDocument();

        await userEvent.click(locationButton(card));
        expect(geolocation.request).toHaveBeenCalledTimes(2);
        await geolocation.allow();
        await expect.element(card.getByText(NEW_YORK_TEXT)).toBeVisible();
      }
    );
  });

  describe("with a location", () => {
    beforeEach(() => {
      localStorage.setItem(LOCATION_KEY, JSON.stringify(NEW_YORK));
    });

    const openPanel = async () => {
      const card = await renderAtNight();
      await userEvent.click(
        card.getByRole("button", { name: "View Observable Objects" })
      );
      return find(page.getByRole("dialog", { name: "Sky Watch" }));
    };

    it("marks PHAs by shape and text in the panel", async () => {
      const panel = await openPanel();

      const heading = (name: string) =>
        panel.getByRole("heading", { name: new RegExp(name) });
      await expect.element(heading("2019 YZ3")).toHaveTextContent("◆ PHA");
      await expect.element(heading("2020 AZ1")).not.toHaveTextContent("PHA");
    });

    it("gives miss distances in LD, with AU on desktop only", async () => {
      await page.viewport(...DESKTOP);
      const panel = await openPanel();

      // (2020 AZ1), the closest object of the week
      await expect.element(panel.getByText(/22\.3 LD/)).toBeVisible();
      const au = panel.getByText("0.0573 AU");
      await expect.element(au).toBeVisible();

      await page.viewport(...MOBILE);
      await expect.element(au).not.toBeVisible();
    });

    it("closes the panel when the location is cleared", async () => {
      const panel = await openPanel();

      await userEvent.click(
        panel.getByRole("button", { name: "Clear location" })
      );

      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      const card = await findCard();
      await expect.element(card.getByText(INTRO)).toBeVisible();
      await expect.element(locationButton(card)).toHaveFocus();
    });

    it("keeps the panel closed when a location is set again", async () => {
      const { allow } = mockGeolocation();
      const panel = await openPanel();
      await userEvent.click(
        panel.getByRole("button", { name: "Clear location" })
      );

      await userEvent.click(locationButton(await findCard()));
      await allow();

      await expect.element(page.getByText(NEW_YORK_TEXT)).toBeVisible();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    });

    it("returns the focus to the card when the panel is closed", async () => {
      const panel = await openPanel();

      await userEvent.click(panel.getByRole("button", { name: "Close" }));

      await expect
        .element(page.getByRole("button", { name: "View Observable Objects" }))
        .toHaveFocus();
    });

    it("keeps the coordinates out of session recordings", async () => {
      await openPanel();

      const coordinates = page.getByText(NEW_YORK_TEXT).elements();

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
    await page.viewport(...MOBILE);
    // 1pm in New York, so nothing is visible
    vi.useFakeTimers({
      now: new Date("2026-12-21T18:00:00Z"),
      toFake: ["Date"],
    });
    const { rerender } = await render(<SkyWatchSkeleton />);
    const { width, height } = box(page.getByTestId("sky-watch-skeleton"));

    await rerender(<SkyWatchSection asteroids={week} />);
    const card = box(await findCard());

    expect(card.width).toBeCloseTo(width, 0);
    expect(card.height).toBeCloseTo(height, 0);
  });

  it("finds visible objects once it gets dark, without other updates", async () => {
    localStorage.setItem(LOCATION_KEY, JSON.stringify(NEW_YORK));
    // 4pm in New York
    vi.useFakeTimers({ now: new Date("2026-01-15T21:00:00Z") });
    const asteroid = {
      id: "1",
      name: "(2026 AA)",
      miss_distance_au: 0.001,
      close_approach_date: "2026-01-16",
    } as SkyWatchAsteroid;
    await render(<SkyWatchSection asteroids={[asteroid]} />);
    await expect
      .element(page.getByText(/^No observable objects/))
      .toBeInTheDocument();

    // 8pm
    vi.setSystemTime(new Date("2026-01-16T01:00:00Z"));
    await act(() => {
      vi.advanceTimersByTime(60_000);
    });

    await expect
      .element(page.getByText("Objects observable tonight"))
      .toBeInTheDocument();
  });

  describe("has a text contrast of at least 4.5:1", () => {
    it("before and after access is denied", async () => {
      const { deny } = mockGeolocation();
      const card = await renderAtNight();
      expect(findLowContrastText()).toEqual([]);

      await userEvent.click(locationButton(card));
      await deny();
      await expect.element(card.getByText(DENIED)).toBeVisible();
      expect(findLowContrastText()).toEqual([]);
    });

    it("on the card and panel with a location", async () => {
      localStorage.setItem(LOCATION_KEY, JSON.stringify(NEW_YORK));
      const card = await renderAtNight();
      expect(findLowContrastText()).toEqual([]);

      await userEvent.click(
        card.getByRole("button", { name: "View Observable Objects" })
      );
      await find(page.getByText("Observable asteroids tonight"));
      expect(findLowContrastText()).toEqual([]);
    });
  });
});
