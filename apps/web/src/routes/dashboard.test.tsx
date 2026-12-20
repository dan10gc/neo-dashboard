import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import { MockEventSource } from "@/test/mocks/event-source";
import { server } from "@/test/mocks/server";

import { DashboardRoute } from "./dashboard";

const API_URL = "http://localhost:3001";
const NASA_FEED_URL = "https://api.nasa.gov/neo/rest/v1/feed";

describe("DashboardRoute", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", API_URL);
    vi.stubEnv("VITE_NASA_API_KEY", "TEST_API_KEY");
    vi.stubGlobal("EventSource", MockEventSource);
    server.use(
      http.get(`${API_URL}/api/events/active`, () =>
        HttpResponse.json({ activeEvents: [], total: 0 })
      )
    );
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const renderRoute = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardRoute />
        </MemoryRouter>
      </QueryClientProvider>
    );

  const failNasaRequests = () =>
    server.use(
      http.get(NASA_FEED_URL, () => new HttpResponse(null, { status: 500 }))
    );

  const refetchNeoData = () =>
    act(() => queryClient.refetchQueries({ queryKey: ["neoData"] }));

  it("keeps the dashboard on screen with a notice when a refetch fails", async () => {
    renderRoute();
    await screen.findByText("Object Designation");
    queryClient.setQueryData(["neoData"], (data: unknown) => data, {
      updatedAt: new Date(2026, 0, 15, 14, 32).getTime(),
    });

    failNasaRequests();
    await refetchNeoData();

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Couldn't refresh asteroid data. Showing data from 14:32"
    );
    expect(screen.getByText("Object Designation")).toBeInTheDocument();
    expect(screen.queryByText("Data Fetch Failed")).not.toBeInTheDocument();
  });

  it("clears the notice when a retry succeeds", async () => {
    renderRoute();
    await screen.findByText("Object Designation");
    failNasaRequests();
    await refetchNeoData();
    const retryButton = await screen.findByRole("button", { name: "Retry" });

    let finishRequest = () => {};
    const requestFinished = new Promise<void>((resolve) => {
      finishRequest = resolve;
    });
    server.use(
      http.get(NASA_FEED_URL, async () => {
        await requestFinished;
        return HttpResponse.json(mockNeoResponse);
      })
    );
    fireEvent.click(retryButton);

    await waitFor(() => expect(retryButton).toBeDisabled());
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't refresh");

    finishRequest();

    await waitFor(() =>
      expect(screen.getByRole("status")).toBeEmptyDOMElement()
    );
    expect(screen.getByText("Object Designation")).toBeInTheDocument();
  });

  it("shows the full-page error when the first load fails", async () => {
    failNasaRequests();
    renderRoute();

    expect(await screen.findByText("Data Fetch Failed")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
