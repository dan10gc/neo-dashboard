import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MockEventSource } from "@/test/mocks/event-source";
import { server } from "@/test/mocks/server";

import { Dashboard } from "./dashboard";
import { preloadDashboardSections } from "./lazy-sections";

const API_URL = "http://localhost:3001";

// The chunk always fails here, as it does after a deploy deletes it
const chunk = vi.hoisted(() => ({ requested: false }));
vi.mock("@/features/sky-watch/components/sky-watch-section", () => {
  chunk.requested = true;
  throw new Error("Failed to fetch dynamically imported module");
});

const renderDashboard = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Dashboard data={undefined} isLoading={false} error={null} />
    </QueryClientProvider>
  );
  expect(
    await screen.findByText("Next Close Approaches")
  ).toBeInTheDocument();
  await act(() => vi.dynamicImportSettled());
};

describe("Dashboard Sky Watch chunk", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", API_URL);
    vi.stubGlobal("EventSource", MockEventSource);
    server.use(
      http.get(`${API_URL}/api/events/active`, () =>
        HttpResponse.json({ activeEvents: [], total: 0 })
      )
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("is not requested when the flag is off", async () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "false");
    preloadDashboardSections();
    await renderDashboard();

    expect(chunk.requested).toBe(false);
  });

  it("leaves the rest of the dashboard working when it fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    await renderDashboard();

    expect(
      await screen.findByText("This section couldn't load")
    ).toBeInTheDocument();
    expect(screen.getByText("Next Close Approaches")).toBeInTheDocument();
  });
});
