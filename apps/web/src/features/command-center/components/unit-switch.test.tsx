import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { UnitSystemProvider } from "@/components/unit-system-provider";
import * as analytics from "@/lib/analytics";
import { blockStorage } from "@/test/blocked-storage";

import { UnitSwitch } from "./unit-switch";

vi.mock("@/lib/analytics", { spy: true });

const renderSwitch = () =>
  render(<UnitSwitch />, { wrapper: UnitSystemProvider });

const option = (name: "Metric" | "Imperial") =>
  page.getByRole("radio", { name });

// How the page uses the choice is tested in routes/command-center.test.tsx and
// routes/command-center-panels.test.tsx
describe("Metric/imperial switch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("is remembered on the next visit", async () => {
    const { unmount } = await renderSwitch();
    await expect.element(option("Metric")).toBeChecked();
    await userEvent.click(page.getByText("Imperial"));
    await unmount();

    await renderSwitch();
    await expect.element(option("Imperial")).toBeChecked();
  });

  it("ignores unit choices saved by older versions", async () => {
    localStorage.setItem("diameterUnit", "mi");
    localStorage.setItem("distanceUnit", "km");
    await renderSwitch();

    await expect.element(option("Metric")).toBeChecked();
  });

  it("changes when storage is blocked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    blockStorage();
    await renderSwitch();
    await userEvent.click(page.getByText("Imperial"));

    await expect.element(option("Imperial")).toBeChecked();
  });

  it("works by keyboard, in a group named Units", async () => {
    await renderSwitch();
    await expect
      .element(page.getByRole("radiogroup", { name: "Units" }))
      .toContainElement(option("Metric"));
    option("Metric").element().focus();

    await userEvent.keyboard("{ArrowRight}");

    await expect.element(option("Imperial")).toHaveFocus();
    await expect.element(option("Imperial")).toBeChecked();
  });

  it("is recorded in analytics when it changes", async () => {
    const trackEvent = vi.mocked(analytics.trackEvent).mockClear();
    await renderSwitch();
    await userEvent.click(page.getByText("Metric"));
    await userEvent.click(page.getByText("Imperial"));

    expect(trackEvent.mock.calls).toEqual([
      ["unit_changed", { old_value: "metric", new_value: "imperial" }],
    ]);
  });
});
