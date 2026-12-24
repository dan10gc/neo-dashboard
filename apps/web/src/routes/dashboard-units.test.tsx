import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import * as analytics from "@/lib/analytics";
import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { blockStorage } from "@/test/blocked-storage";
import { setupDashboardTests } from "@/test/dashboard";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";
import { worker } from "@/test/mocks/browser";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";

vi.mock("@/lib/analytics", { spy: true });

const findRegion = (name: string) => screen.findByRole("region", { name });
const findOption = (name: "Metric" | "Imperial") =>
  screen.findByRole("radio", { name });

const ticks = (section: HTMLElement, axis: "xAxis" | "yAxis") => [
  ...section.querySelectorAll(
    `.recharts-${axis} .recharts-cartesian-axis-tick-value`
  ),
];
const tickLabels = (section: HTMLElement, axis: "xAxis" | "yAxis") =>
  ticks(section, axis).map((tick) => tick.textContent);

/** The object's text in the table or list, which is the same in both */
const rowText = (section: HTMLElement, name: string) =>
  [...section.querySelectorAll("tr, li")].find((row) =>
    row.textContent?.startsWith(name)
  )?.textContent;

const setup = (viewport: readonly [number, number]) => {
  setupDashboardTests();

  beforeEach(async () => {
    localStorage.clear();
    await page.viewport(...viewport);
    vi.useFakeTimers({
      now: new Date("2026-12-21T14:00:00Z"),
      toFake: ["Date"],
    });
    worker.use(
      http.get(NASA_FEED_URL, () => HttpResponse.json(mockNeoWeekResponse))
    );
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
    await page.viewport(414, 896);
  });
};

describe.each([
  { layout: "desktop", viewport: DESKTOP },
  { layout: "mobile", viewport: MOBILE },
])("Metric/imperial switch on $layout", ({ viewport }) => {
  setup(viewport);

  it("changes sizes and speeds on the whole page, and back", async () => {
    renderApp();
    const alert = await findRegion("Close approach alert");
    const approaches = await findRegion("Close approaches");
    const chart = await findRegion("Size vs. speed");
    fireEvent.click(within(approaches).getByRole("button", { name: /Show all/ }));
    const plot = await within(chart).findByRole("application");
    const showLargest = () => {
      fireEvent.keyDown(plot, { key: "Escape" });
      fireEvent.keyDown(plot, { key: "ArrowLeft" });
      return within(chart).getByRole("tooltip");
    };

    expect(await findOption("Metric")).toBeChecked();
    expect(alert).toHaveTextContent("(2019 YZ3), 334 m,");
    expect(alert).toHaveTextContent("28.2 km/s");

    fireEvent.click(await findOption("Imperial"));

    expect(await findOption("Imperial")).toBeChecked();
    expect(alert).toHaveTextContent(/\(2019 YZ3\), 1,09\d ft,/);
    expect(alert).toHaveTextContent("17.5 mi/s");
    const size = alert.textContent!.match(/1,09\d ft/)![0];
    expect(rowText(approaches, "(2019 YZ3)")).toContain(size);
    expect(rowText(approaches, "(2019 YZ3)")).toContain("22.8 LD");

    const largest = rowText(approaches, "33342 (1998 WT24)")!;
    const [largestSize] = largest.match(/\d,\d{3} ft|\d\.\d mi(?!\/)/)!;
    expect(largest).toContain("7.6 mi/s");
    expect(showLargest()).toHaveTextContent(
      `33342 (1998 WT24)Diameter: ${largestSize}Speed: 7.6 mi/s`
    );
    expect(chart).toHaveTextContent("Speed, mi/s ↑");
    await waitFor(() => {
      expect(tickLabels(chart, "xAxis")).toEqual([
        "100 ft", "1,000 ft", "1 mi", "10 mi", "50 mi",
      ]);
      expect(tickLabels(chart, "yAxis")).toEqual(["0", "5", "10", "15", "20"]);
    });
    for (const section of [alert, approaches, chart]) {
      expect(section).not.toHaveTextContent(/\d (m|km)\b|km\/s/);
    }

    fireEvent.click(await findOption("Metric"));
    expect(alert).toHaveTextContent("334 m");
    expect(showLargest()).toHaveTextContent("1.5 kmSpeed: 12.2 km/s");
  });

  it.each([
    { week: "a normal week", smallest: undefined },
    { week: "a week with a tiny object", smallest: 0.4 },
  ])("has imperial size steps that don't overlap in $week", async ({ smallest }) => {
    localStorage.setItem("unitSystem", "imperial");
    if (smallest) {
      const week = structuredClone(mockNeoWeekResponse);
      const [neo] = Object.values(week.near_earth_objects).flat();
      neo.estimated_diameter.meters = {
        estimated_diameter_min: smallest / Math.sqrt(5),
        estimated_diameter_max: smallest,
      };
      worker.use(http.get(NASA_FEED_URL, () => HttpResponse.json(week)));
    }
    renderApp();
    const chart = await findRegion("Size vs. speed");
    await waitFor(() => expect(ticks(chart, "xAxis")).toHaveLength(
      smallest && viewport === MOBILE ? 3 : 5
    ));

    const boxes = ticks(chart, "xAxis").map((t) => t.getBoundingClientRect());
    boxes.slice(1).forEach((box, i) => {
      expect(box.left).toBeGreaterThan(boxes[i].right);
    });
  });

  it("is beside the page's heading, above everything it changes", async () => {
    renderApp();
    const alert = await findRegion("Close approach alert");
    const heading = screen
      .getByRole("heading", { name: "This week near Earth" })
      .getBoundingClientRect();
    const units = screen
      .getByRole("radiogroup", { name: "Units" })
      .getBoundingClientRect();

    expect(units.left).toBeGreaterThan(heading.right);
    // On one line, with the heading not wrapped
    expect(heading.height).toBeLessThan(units.height + 1);
    expect(units.top).toBeLessThan(heading.bottom);
    expect(units.bottom).toBeLessThan(alert.getBoundingClientRect().top);
    expect(
      within(await findRegion("Close approaches")).queryByRole("radio")
    ).not.toBeInTheDocument();
  });

  it("fits the page's width in imperial", async () => {
    localStorage.setItem("unitSystem", "imperial");
    renderApp();
    const approaches = await findRegion("Close approaches");
    fireEvent.click(within(approaches).getByRole("button", { name: /Show all/ }));

    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
  });
});

describe("Metric/imperial choice", () => {
  setup(DESKTOP);

  it("is remembered on the next visit", async () => {
    const { unmount } = renderApp();
    fireEvent.click(await findOption("Imperial"));
    unmount();

    renderApp();
    expect(await findOption("Imperial")).toBeChecked();
  });

  it("ignores unit choices saved by older versions", async () => {
    localStorage.setItem("diameterUnit", "mi");
    localStorage.setItem("distanceUnit", "km");
    renderApp();
    expect(await findOption("Metric")).toBeChecked();
  });

  it("works for the visit when storage is blocked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
    renderApp();
    fireEvent.click(await findOption("Imperial"));
    expect(await findRegion("Close approach alert")).toHaveTextContent("mi/s");

    // To another page and back
    fireEvent.click(screen.getByRole("link", { name: /How alert levels work/ }));
    await waitFor(() =>
      expect(screen.queryByRole("radio")).not.toBeInTheDocument()
    );
    fireEvent.click(screen.getAllByRole("link", { name: "Dashboard" })[0]);
    expect(await findOption("Imperial")).toBeChecked();
  });

  it("works by keyboard, in a group named Units", async () => {
    renderApp();
    const metric = await findOption("Metric");
    expect(screen.getByRole("radiogroup", { name: "Units" })).toContainElement(
      metric
    );
    act(() => metric.focus());

    await userEvent.keyboard("{ArrowRight}");

    expect(await findOption("Imperial")).toHaveFocus();
    expect(await findOption("Imperial")).toBeChecked();
  });

  it("is recorded in analytics when it changes", async () => {
    const trackEvent = vi.mocked(analytics.trackEvent).mockClear();
    renderApp();
    fireEvent.click(await findOption("Metric"));
    fireEvent.click(await findOption("Imperial"));

    expect(
      trackEvent.mock.calls.filter(([event]) => event === "unit_changed")
    ).toEqual([
      ["unit_changed", { old_value: "metric", new_value: "imperial" }],
    ]);
  });
});
