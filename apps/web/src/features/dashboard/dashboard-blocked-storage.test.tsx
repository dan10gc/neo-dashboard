import { screen } from "@testing-library/react";
import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blockStorage } from "@/test/blocked-storage";
import { renderDashboard, setupDashboardTests } from "@/test/dashboard";

describe("Dashboard with storage blocked", () => {
  setupDashboardTests();

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads", () => {
    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "This week near Earth" })
    ).toBeInTheDocument();
  });

  it("tracks the view without claiming it is a first visit", () => {
    const capture = vi.spyOn(posthog, "capture");

    renderDashboard();

    expect(capture).toHaveBeenCalledWith("dashboard_viewed", {});
  });
});
