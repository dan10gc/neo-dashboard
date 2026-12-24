import { act, configure, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import posthog from "posthog-js";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import App from "@/App";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";
import type { NearEarthObject, NeoFeedResponse } from "@/types/neo";

// Loading the whole app with 40 objects can take longer than the default second
configure({ asyncUtilTimeout: 10_000 });

const MOBILE: [number, number] = [390, 844];
const DESKTOP: [number, number] = [1280, 900];

const weekWith = (
  change: (neo: NearEarthObject) => NearEarthObject
): NeoFeedResponse => ({
  ...mockNeoWeekResponse,
  near_earth_objects: Object.fromEntries(
    Object.entries(mockNeoWeekResponse.near_earth_objects).map(
      ([date, objects]) => [date, objects.map(change)]
    )
  ),
});

const weekWithoutPhas = weekWith((neo) => ({
  ...neo,
  is_potentially_hazardous_asteroid: false,
}));

const weekWithPhaInsideMoonOrbit = weekWith((neo) =>
  neo.name === "(2019 YZ3)"
    ? {
        ...neo,
        close_approach_data: neo.close_approach_data.map((approach) => ({
          ...approach,
          miss_distance: {
            ...approach.miss_distance,
            astronomical: "0.0020565553",
            lunar: "0.8",
          },
        })),
      }
    : neo
);

const respondWith = (response: NeoFeedResponse) =>
  worker.use(http.get(NASA_FEED_URL, () => HttpResponse.json(response)));

const renderApp = () =>
  renderWithQueryClient(
    <MemoryRouter>
      <App />
    </MemoryRouter>
  );

const findCard = () =>
  screen.findByRole("region", { name: "Close approach alert" });

const queryCard = () =>
  screen.queryByRole("region", { name: "Close approach alert" });

/** The value shown under a stat's label */
const stat = (card: HTMLElement, label: string) =>
  within(card)
    .getAllByRole("term")
    .find((term) => term.textContent === label)?.nextElementSibling
    ?.textContent;

describe("Dashboard alert card", () => {
  setupDashboardTests();
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    respondWith(mockNeoWeekResponse);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("explains the week with its level, the PHA behind it and four stats", async () => {
    renderApp();
    const card = await findCard();

    expect(
      screen.getByRole("heading", { name: "This week near Earth" })
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("heading", { name: "Tracked" })
    ).toBeInTheDocument();
    const meter = within(card).getByRole("meter", { name: "Alert level" });
    expect(meter).toHaveAttribute("aria-valuenow", "2");
    expect(meter).toHaveAttribute("aria-valuemin", "1");
    expect(meter).toHaveAttribute("aria-valuemax", "5");
    expect(card).toHaveTextContent(
      "Closest potentially hazardous pass this week: (2019 YZ3), 334 m, 22.8 lunar distances on Fri, Dec 25."
    );
    expect(stat(card, "Tracked")).toBe("40");
    expect(stat(card, "PHAs")).toBe("3");
    expect(stat(card, "Closest object")).toBe("22.3 LD");
    expect(stat(card, "Fastest object")).toBe("28.2 km/s");
  });

  it("is level 1 Routine in a week without PHAs, and names the closest object", async () => {
    respondWith(weekWithoutPhas);
    renderApp();
    const card = await findCard();

    expect(
      within(card).getByRole("heading", { name: "Routine" })
    ).toBeInTheDocument();
    expect(within(card).getByRole("meter")).toHaveAttribute(
      "aria-valuenow",
      "1"
    );
    expect(card).toHaveTextContent(
      "No potentially hazardous asteroids pass Earth this week. The closest object is (2020 AZ1), 28 m, 22.3 lunar distances away on Tue, Dec 22."
    );
    expect(stat(card, "PHAs")).toBe("0");
  });

  it.each([
    { week: "with a PHA", response: mockNeoWeekResponse, level: "Tracked", score: 2, phas: 3 },
    { week: "without PHAs", response: weekWithoutPhas, level: "Routine", score: 1, phas: 0 },
  ])(
    "links to the alert levels page and reports the level $week",
    async ({ response, level, score, phas }) => {
      const capture = vi.spyOn(posthog, "capture");
      respondWith(response);
      renderApp();

      fireEvent.click(
        within(await findCard()).getByRole("link", {
          name: "How alert levels work",
        })
      );

      expect(
        await screen.findByText("Understanding Close Approach Alerts")
      ).toBeInTheDocument();
      expect(capture).toHaveBeenCalledWith("close_approach_learn_more_clicked", {
        alert_level: level,
        alert_score: score,
        total_hazardous: phas,
        source: "close_approach_assessment_card",
      });
    }
  );

  it("stays still at the highest level", async () => {
    respondWith(weekWithPhaInsideMoonOrbit);
    renderApp();
    const card = await findCard();
    expect(
      within(card).getByRole("heading", { name: "Inside the Moon's orbit" })
    ).toBeInTheDocument();

    const borders = new Set<string>();
    const end = performance.now() + 500;
    while (performance.now() < end) {
      borders.add(getComputedStyle(card).borderColor);
      await new Promise(requestAnimationFrame);
    }

    expect(borders.size).toBe(1);
    expect(card.getAnimations({ subtree: true })).toEqual([]);
  });
});

describe("Dashboard alert card and Sky Watch row", () => {
  setupDashboardTests();

  /** Controls when PostHog's flags arrive */
  const mockSkyWatchFlag = () => {
    let enabled: boolean | undefined;
    let notify = () => {};
    vi.spyOn(posthog, "isFeatureEnabled").mockImplementation(() => enabled);
    vi.spyOn(posthog, "onFeatureFlags").mockImplementation((callback) => {
      notify = () => callback([], {});
      return () => {};
    });
    return (value: boolean) => {
      enabled = value;
      act(() => notify());
    };
  };

  const rect = (element: Element) => element.getBoundingClientRect();
  const skyWatchCard = async () =>
    (await screen.findByText("Use my location")).closest(
      "[data-slot=card]"
    )!;
  const placeholder = () => screen.queryByTestId("alert-card-skeleton");

  beforeEach(() => respondWith(mockNeoWeekResponse));

  afterEach(async () => {
    vi.restoreAllMocks();
    await page.viewport(414, 896);
  });

  it("gives the alert card the full width without Sky Watch", async () => {
    mockSkyWatchFlag()(false);
    await page.viewport(...DESKTOP);
    renderApp();
    const card = await findCard();

    // The table always has the full width
    const table = await screen.findByRole("region", {
      name: "Close approaches",
    });
    expect(rect(card).width).toBe(rect(table).width);
    expect(screen.queryByText("Quick Surveillance Stats")).not.toBeInTheDocument();
    expect(screen.queryByText(/systems nominal/i)).not.toBeInTheDocument();
  });

  it("puts Sky Watch beside the alert card on desktop and below it on mobile", async () => {
    mockSkyWatchFlag()(true);
    await page.viewport(...DESKTOP);
    renderApp();
    const card = await findCard();
    const skyWatch = await skyWatchCard();

    // The cards slide in one after the other
    await waitFor(() => {
      expect(rect(skyWatch).top).toBe(rect(card).top);
      expect(rect(skyWatch).height).toBe(rect(card).height);
    });
    expect(rect(skyWatch).left).toBeGreaterThan(rect(card).right);

    await act(() => page.viewport(...MOBILE));
    expect(rect(skyWatch).top).toBeGreaterThan(rect(card).bottom);
    expect(document.documentElement.scrollWidth).toBe(MOBILE[0]);
  });

  it("keeps the placeholder until the Sky Watch flag is known", async () => {
    const setFlag = mockSkyWatchFlag();
    renderApp();
    // The rest of the dashboard has loaded
    await screen.findByText("Close approaches");
    expect(placeholder()).toBeInTheDocument();
    expect(queryCard()).not.toBeInTheDocument();

    setFlag(true);

    expect(queryCard()).toBeInTheDocument();
    expect(placeholder()).not.toBeInTheDocument();
    expect(await skyWatchCard()).toBeInTheDocument();
  });

  it("shows the alert card without Sky Watch when the flag doesn't arrive", async () => {
    mockSkyWatchFlag();
    renderApp();
    await screen.findByText("Close approaches");

    await waitFor(() => expect(queryCard()).toBeInTheDocument(), {
      timeout: 1_500,
    });
    expect(screen.queryByText("What can I see tonight?")).not.toBeInTheDocument();
  });

  it.each([
    { layout: "desktop, full width", viewport: DESKTOP, skyWatch: false },
    { layout: "desktop, beside Sky Watch", viewport: DESKTOP, skyWatch: true },
    { layout: "mobile", viewport: MOBILE, skyWatch: false },
  ])("has a placeholder of the same size ($layout)", async ({ viewport, skyWatch }) => {
    mockSkyWatchFlag()(skyWatch);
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
    await page.viewport(...viewport);
    renderApp();
    const { width, height } = rect(await screen.findByTestId("alert-card-skeleton"));

    respond();
    const card = await findCard();

    // The card can take a moment to slide in
    await waitFor(() => {
      expect(rect(card).width).toBeCloseTo(width, 0);
      expect(rect(card).height).toBeCloseTo(height, 0);
    }, { timeout: 2_000 });
  });
});
