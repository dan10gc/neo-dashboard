import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { renderApp } from "@/test/app";
import { find } from "@/test/locators";

import indexHtml from "../../index.html?raw";
import sitemap from "../../public/sitemap.xml?raw";

vi.mock("@/routes/command-center", () => ({
  CommandCenterRoute: () => <p>Command center content</p>,
}));

const HOME = "https://neomonitor.app/";
const ALERT_LEVELS = "https://neomonitor.app/close-approach-info";

const canonicals = () =>
  [...document.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')].map(
    (link) => link.href
  );

describe("Canonical links", () => {
  it.each([
    { path: "/", content: "Command center content", expected: HOME },
    {
      path: "/?asteroid=2026-YP",
      content: "Command center content",
      expected: HOME,
    },
    {
      path: "/close-approach-info",
      content: "Understanding Close Approach Alerts",
      expected: ALERT_LEVELS,
    },
  ])("has one at $path", async ({ path, content, expected }) => {
    await renderApp(path);
    await find(page.getByText(content));

    expect(canonicals()).toEqual([expected]);
  });

  it("has none on the not found page, and follows links to other pages", async () => {
    await renderApp("/nope");
    await find(page.getByRole("heading", { name: "Page not found" }));
    expect(canonicals()).toEqual([]);

    await userEvent.click(
      page.getByRole("link", { name: "How alert levels work" })
    );
    await find(page.getByText("Understanding Close Approach Alerts"));
    expect(canonicals()).toEqual([ALERT_LEVELS]);

    await userEvent.click(
      page.getByRole("link", { name: /Back to this week/ }).elements()[0]
    );
    await find(page.getByText("Command center content"));
    expect(canonicals()).toEqual([HOME]);
  });

  it("isn't also in index.html, which every page shares", () => {
    expect(indexHtml).not.toContain('rel="canonical"');
  });

  it("matches the addresses in the sitemap", () => {
    const xml = new DOMParser().parseFromString(sitemap, "application/xml");
    const addresses = [...xml.getElementsByTagName("loc")].map(
      (loc) => loc.textContent
    );

    expect(addresses).toEqual([HOME, ALERT_LEVELS]);
  });
});
