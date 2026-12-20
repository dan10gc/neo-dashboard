import { act, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";
import { worker } from "@/test/mocks/browser";

import { Dashboard } from "./dashboard";
import { preloadDashboardSections } from "./lazy-sections";

const chunkRequested = vi.fn();

const renderDashboard = async () => {
  renderWithQueryClient(
    <Dashboard data={undefined} isLoading={false} error={null} />
  );
  expect(
    await screen.findByText("Next Close Approaches")
  ).toBeInTheDocument();
  await act(() => vi.dynamicImportSettled());
};

describe("Dashboard Sky Watch chunk", () => {
  setupDashboardTests();

  // The chunk always fails here, as it does after a deploy deletes it
  beforeEach(() => {
    worker.use(
      http.get("*/sky-watch-section.tsx", () => {
        chunkRequested();
        return HttpResponse.error();
      })
    );
  });

  afterEach(() => {
    chunkRequested.mockClear();
    vi.restoreAllMocks();
  });

  it("is not requested when the flag is off", async () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "false");
    preloadDashboardSections();
    await renderDashboard();

    expect(chunkRequested).not.toHaveBeenCalled();
  });

  it("leaves the rest of the dashboard working when it fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    await renderDashboard();

    expect(
      await screen.findByText("This section couldn't load")
    ).toBeInTheDocument();
    expect(chunkRequested).toHaveBeenCalled();
    expect(screen.getByText("Next Close Approaches")).toBeInTheDocument();
  });
});
