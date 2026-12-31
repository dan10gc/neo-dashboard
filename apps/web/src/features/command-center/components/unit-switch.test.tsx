import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { UnitSystemProvider } from "@/components/unit-system-provider";
import * as analytics from "@/lib/analytics";
import { blockStorage } from "@/test/blocked-storage";

import { UnitSwitch } from "./unit-switch";

vi.mock("@/lib/analytics", { spy: true });

const renderSwitch = () =>
  render(<UnitSwitch />, { wrapper: UnitSystemProvider });

const option = (name: "Metric" | "Imperial") =>
  screen.getByRole("radio", { name });

// How the page uses the choice is tested in routes/command-center.test.tsx and
// routes/command-center-panels.test.tsx
describe("Metric/imperial switch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("is remembered on the next visit", () => {
    const { unmount } = renderSwitch();
    expect(option("Metric")).toBeChecked();
    fireEvent.click(option("Imperial"));
    unmount();

    renderSwitch();
    expect(option("Imperial")).toBeChecked();
  });

  it("ignores unit choices saved by older versions", () => {
    localStorage.setItem("diameterUnit", "mi");
    localStorage.setItem("distanceUnit", "km");
    renderSwitch();

    expect(option("Metric")).toBeChecked();
  });

  it("changes when storage is blocked", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
    renderSwitch();
    fireEvent.click(option("Imperial"));

    expect(option("Imperial")).toBeChecked();
  });

  it("works by keyboard, in a group named Units", async () => {
    renderSwitch();
    expect(screen.getByRole("radiogroup", { name: "Units" })).toContainElement(
      option("Metric")
    );
    act(() => option("Metric").focus());

    await userEvent.keyboard("{ArrowRight}");

    expect(option("Imperial")).toHaveFocus();
    expect(option("Imperial")).toBeChecked();
  });

  it("is recorded in analytics when it changes", () => {
    const trackEvent = vi.mocked(analytics.trackEvent).mockClear();
    renderSwitch();
    fireEvent.click(option("Metric"));
    fireEvent.click(option("Imperial"));

    expect(trackEvent.mock.calls).toEqual([
      ["unit_changed", { old_value: "metric", new_value: "imperial" }],
    ]);
  });
});
