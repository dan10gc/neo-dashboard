import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import posthog from "posthog-js";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { findLowContrastText } from "@/test/contrast";
import { renderWithQueryClient, setupDashboardTests } from "@/test/dashboard";
import { worker } from "@/test/mocks/browser";

import { DashboardRoute } from "./dashboard";

setupDashboardTests();

beforeEach(() => {
  worker.use(
    http.get("*/size-velocity-scatter.tsx", () => HttpResponse.error())
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

const renderRoute = () =>
  renderWithQueryClient(
    <MemoryRouter>
      <DashboardRoute />
    </MemoryRouter>
  );

it("shows a local fallback when one chunk fails and keeps the other sections", async () => {
  const captureException = vi.spyOn(posthog, "captureException");
  renderRoute();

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

it("shows the fallback with a text contrast of at least 4.5:1", async () => {
  renderRoute();
  await screen.findByRole("alert");

  expect(findLowContrastText()).toEqual([]);
});
