import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TransformedNeoData } from "@/hooks/useNeoNasaQuery";
import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";

import { Dashboard } from "./dashboard";

// Stand-ins for the heavy sections, which count how often they render
const sectionRenders = vi.hoisted(() => ({ count: 0 }));
vi.mock("./lazy-sections", async (importOriginal) => {
  const section = (name: string) => () => {
    sectionRenders.count += 1;
    return <div>{name}</div>;
  };
  return {
    ...(await importOriginal<typeof import("./lazy-sections")>()),
    ApproachBarChart: section("Bar chart"),
    SizeVelocityScatter: section("Scatter chart"),
    AsteroidTable: section("Asteroid table"),
  };
});

setupDashboardTests();

const renderDashboard = (data?: TransformedNeoData) =>
  renderWithQueryClient(
    <Dashboard data={data} isLoading={false} error={null} />
  );

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

// Wait out everything that re-renders the dashboard after it mounts: the chunks,
// the stream connecting, the events request and the animations
const settle = async () => {
  await act(() => vi.dynamicImportSettled());
  await act(() => vi.waitFor(() => screen.getByText("LIVE")));
  await act(() => vi.advanceTimersByTimeAsync(5_000));
};

describe("Dashboard charts and table", () => {
  const renderSettledDashboard = async () => {
    vi.useFakeTimers();
    renderDashboard();
    await settle();
    expect(screen.getByText("Asteroid table")).toBeInTheDocument();
    sectionRenders.count = 0;
  };

  it("do not re-render while the event stream is connected and idle", async () => {
    await renderSettledDashboard();

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(sectionRenders.count).toBe(0);
  });

  it("do not re-render when the Sky Watch sheet opens", async () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    await renderSettledDashboard();

    fireEvent.click(screen.getByRole("button", { name: "See What's Visible" }));

    expect(
      screen.getByRole("dialog", { name: "Sky Watch" })
    ).toBeInTheDocument();
    expect(sectionRenders.count).toBe(0);
  });
});

describe("Dashboard Sky Watch card", () => {
  it("finds visible objects once it gets dark, without other updates", async () => {
    const newYork = { latitude: 40.7128, longitude: -74.006 };
    localStorage.setItem(
      "neo-dashboard-observer-location",
      JSON.stringify(newYork)
    );
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    // 4pm in New York
    vi.useFakeTimers({ now: new Date("2026-01-15T21:00:00Z") });
    renderDashboard({
      asteroidTableData: [
        {
          id: "1",
          name: "(2026 AA)",
          miss_distance_au: 0.001,
          close_approach_date: "2026-01-16",
        },
      ],
    } as TransformedNeoData);
    await settle();
    expect(screen.getByText("No Observable Objects")).toBeInTheDocument();

    // 8pm
    vi.setSystemTime(new Date("2026-01-16T01:00:00Z"));
    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(screen.getByText("Objects Observable Tonight")).toBeInTheDocument();
  });
});
