import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";

import { Dashboard } from "./dashboard";
import { preloadDashboardSections } from "./lazy-sections";

// The chunk always fails here, as it does after a deploy deletes it
const chunk = vi.hoisted(() => ({ requested: false }));
vi.mock("@/features/sky-watch/components/sky-watch-section", () => {
  chunk.requested = true;
  throw new Error("Failed to fetch dynamically imported module");
});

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

  afterEach(() => {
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
