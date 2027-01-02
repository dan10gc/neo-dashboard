import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { findLowContrastText } from "@/test/contrast";
import { find, findAll } from "@/test/locators";

const BRAND = "NEO MonitorAsteroids near Earth";
const nav = () => page.getByRole("navigation", { name: "Main" });
const links = () =>
  nav()
    .getByRole("link")
    .elements()
    .map((link) => link.textContent);
const currentPage = () =>
  nav().getByRole("link").and(page.getByCss("[aria-current=page]"));
const findInfoPage = () =>
  find(page.getByText("Understanding Close Approach Alerts"));
const findAlert = () =>
  find(page.getByRole("heading", { level: 1, name: "NEO Monitor" }));

describe("Site navigation", () => {
  afterEach(() => page.viewport(414, 896));

  it("links to both pages on desktop, and marks the current one", async () => {
    await page.viewport(...DESKTOP);
    await renderApp("/close-approach-info");
    await findInfoPage();
    expect(links()).toEqual(["This week", "Alert levels"]);
    await expect.element(currentPage()).toHaveTextContent("Alert levels");

    await userEvent.click(nav().getByRole("link", { name: "This week" }));

    // The command center has its own header and footer
    await findAlert();
    await expect.element(nav()).not.toBeInTheDocument();
  });

  it("links the title to the command center on mobile, without a menu", async () => {
    await page.viewport(...MOBILE);
    await renderApp("/close-approach-info");
    await findInfoPage();
    expect(links()).toEqual([BRAND, "Alert levels"]);
    await expect.element(currentPage()).toHaveTextContent("Alert levels");
    await expect
      .element(page.getByRole("button", { name: /menu/i }))
      .not.toBeInTheDocument();

    await userEvent.click(nav().getByRole("link", { name: /NEO Monitor/ }));

    await findAlert();
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "mobile", viewport: MOBILE },
  ])("leaves one main heading per page on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    const { unmount } = await renderApp();
    expect(await findAll(page.getByRole("heading", { level: 1 }))).toHaveLength(
      1
    );
    await unmount();

    await renderApp("/close-approach-info");
    await findInfoPage();
    await expect
      .element(page.getByRole("heading", { level: 1 }))
      .toHaveLength(1);
  });

  it("shows on a direct visit before the page has loaded", async () => {
    await renderApp("/close-approach-info");

    await expect.element(nav()).toBeVisible();
  });
});

describe("Alert levels page", () => {
  it("has a text contrast of at least 4.5:1, with every section open", async () => {
    await renderApp("/close-approach-info");
    await findInfoPage();
    for (const section of page
      .getByRole("button", { expanded: false })
      .elements()) {
      await userEvent.click(section);
    }

    expect(findLowContrastText()).toEqual([]);
  });
});
