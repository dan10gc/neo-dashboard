import { screen } from "@testing-library/react";
import posthog from "posthog-js";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";

import { DashboardRoute } from "./dashboard";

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

setupDashboardTests();

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("shows a local fallback when one chunk fails and keeps the other sections", async () => {
  const captureException = vi.spyOn(posthog, "captureException");
  renderWithQueryClient(
    <MemoryRouter>
      <DashboardRoute />
    </MemoryRouter>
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
