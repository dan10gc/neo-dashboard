import type { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";
import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import { worker } from "@/test/mocks/browser";

import { DashboardRoute } from "./dashboard";

const NASA_FEED_URL = "https://api.nasa.gov/neo/rest/v1/feed";

describe("DashboardRoute", () => {
  setupDashboardTests();

  const renderRoute = () =>
    renderWithQueryClient(
      <MemoryRouter>
        <DashboardRoute />
      </MemoryRouter>
    );

  const failNasaRequests = () =>
    worker.use(
      http.get(NASA_FEED_URL, () => new HttpResponse(null, { status: 500 }))
    );

  const refetchNeoData = (queryClient: QueryClient) =>
    act(() => queryClient.refetchQueries({ queryKey: ["neoData"] }));

  it("keeps the dashboard on screen with a notice when a refetch fails", async () => {
    const { queryClient } = renderRoute();
    await screen.findByText("Object Designation");
    queryClient.setQueryData(["neoData"], (data: unknown) => data, {
      updatedAt: new Date(2026, 0, 15, 14, 32).getTime(),
    });

    failNasaRequests();
    await refetchNeoData(queryClient);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Couldn't refresh asteroid data. Showing data from 14:32"
    );
    expect(screen.getByText("Object Designation")).toBeInTheDocument();
    expect(screen.queryByText("Data Fetch Failed")).not.toBeInTheDocument();
  });

  it("clears the notice when a retry succeeds", async () => {
    const { queryClient } = renderRoute();
    await screen.findByText("Object Designation");
    failNasaRequests();
    await refetchNeoData(queryClient);
    const retryButton = await screen.findByRole("button", { name: "Retry" });

    let finishRequest = () => {};
    const requestFinished = new Promise<void>((resolve) => {
      finishRequest = resolve;
    });
    worker.use(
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
