import { fireEvent, screen } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blockStorage } from "@/test/blocked-storage";
import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";

import { Dashboard } from "./dashboard";

const renderDashboard = () =>
  renderWithQueryClient(
    <Dashboard data={undefined} isLoading={false} error={null} />
  );

describe("Dashboard with storage blocked", () => {
  setupDashboardTests();

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads and lets the user change units", () => {
    renderDashboard();

    fireEvent.click(
      screen.getByRole("button", { name: "Toggle diameter unit from km" })
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle distance unit from AU" })
    );

    expect(
      screen.getByRole("button", { name: "Toggle diameter unit from mi" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Toggle distance unit from LD" })
    ).toBeInTheDocument();
  });

  it("tracks the view without claiming it is a first visit", () => {
    const capture = vi.spyOn(posthog, "capture");

    renderDashboard();

    expect(capture).toHaveBeenCalledWith("dashboard_viewed", {});
  });
});
