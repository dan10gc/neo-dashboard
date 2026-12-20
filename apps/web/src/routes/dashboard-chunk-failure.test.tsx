import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import posthog from "posthog-js";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { MockEventSource } from "@/test/mocks/event-source";
import { server } from "@/test/mocks/server";

import { DashboardRoute } from "./dashboard";

const API_URL = "http://localhost:3001";

// Throws when the export is read, so the module can be imported up front below
vi.mock("@/features/dashboard/components/size-velocity-scatter", () => ({
  get SizeVelocityScatter() {
    throw new Error("Failed to fetch dynamically imported module");
  },
}));

// The route imports each chunk twice: early, then on render. While Vitest is
// still setting up a mock, a second import gets the real module instead.
beforeAll(async () => {
  await import("@/features/dashboard/components/size-velocity-scatter");
});

beforeEach(() => {
  vi.stubEnv("VITE_API_URL", API_URL);
  vi.stubEnv("VITE_NASA_API_KEY", "TEST_API_KEY");
  vi.stubGlobal("EventSource", MockEventSource);
  vi.spyOn(console, "error").mockImplementation(() => {});
  server.use(
    http.get(`${API_URL}/api/events/active`, () =>
      HttpResponse.json({ activeEvents: [], total: 0 })
    )
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("shows a local fallback when one chunk fails and keeps the other sections", async () => {
  const captureException = vi.spyOn(posthog, "captureException");
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <DashboardRoute />
      </MemoryRouter>
    </QueryClientProvider>
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "This section couldn't load"
  );
  expect(
    await screen.findByText("Close Approaches Over Time")
  ).toBeInTheDocument();
  expect(await screen.findByText("Asteroid Catalog")).toBeInTheDocument();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(captureException).toHaveBeenCalledOnce();
  expect(captureException).toHaveBeenCalledWith(
    expect.any(Error),
    expect.objectContaining({ section: "size-velocity-scatter" })
  );
});
