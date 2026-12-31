import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { findLowContrastText } from "@/test/contrast";

const BRAND = "NEO MonitorAsteroids near Earth";
const nav = () => screen.getByRole("navigation", { name: "Main" });
const queryNav = () => screen.queryByRole("navigation", { name: "Main" });
const links = () =>
  within(nav())
    .getAllByRole("link")
    .map((link) => link.textContent);
const currentPage = () => within(nav()).getByRole("link", { current: "page" });
const findInfoPage = () =>
  screen.findByText("Understanding Close Approach Alerts");
const findAlert = () =>
  screen.findByRole("heading", { level: 1, name: "NEO Monitor" });

describe("Site navigation", () => {
  afterEach(() => page.viewport(414, 896));

  it("links to both pages on desktop, and marks the current one", async () => {
    await page.viewport(...DESKTOP);
    renderApp("/close-approach-info");
    await findInfoPage();
    expect(links()).toEqual(["This week", "Alert levels"]);
    expect(currentPage()).toHaveTextContent("Alert levels");

    fireEvent.click(within(nav()).getByRole("link", { name: "This week" }));

    // The command center has its own header and footer
    await findAlert();
    expect(queryNav()).toBeNull();
  });

  it("links the title to the command center on mobile, without a menu", async () => {
    await page.viewport(...MOBILE);
    renderApp("/close-approach-info");
    await findInfoPage();
    expect(links()).toEqual([BRAND, "Alert levels"]);
    expect(currentPage()).toHaveTextContent("Alert levels");
    expect(screen.queryByRole("button", { name: /menu/i })).toBeNull();

    fireEvent.click(within(nav()).getByRole("link", { name: /NEO Monitor/ }));

    await findAlert();
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "mobile", viewport: MOBILE },
  ])("leaves one main heading per page on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    const { unmount } = renderApp();
    expect(await screen.findAllByRole("heading", { level: 1 })).toHaveLength(1);
    unmount();

    renderApp("/close-approach-info");
    await findInfoPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows on a direct visit before the page has loaded", () => {
    renderApp("/close-approach-info");

    expect(nav()).toBeVisible();
  });
});

describe("Alert levels page", () => {
  it("has a text contrast of at least 4.5:1, with every section open", async () => {
    renderApp("/close-approach-info");
    await findInfoPage();
    for (const section of screen.getAllByRole("button", { expanded: false })) {
      fireEvent.click(section);
    }

    expect(findLowContrastText()).toEqual([]);
  });
});
