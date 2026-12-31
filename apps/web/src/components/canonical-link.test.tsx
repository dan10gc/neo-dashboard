import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderApp } from "@/test/app";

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
    renderApp(path);
    await screen.findByText(content);

    expect(canonicals()).toEqual([expected]);
  });

  it("has none on the not found page, and follows links to other pages", async () => {
    renderApp("/nope");
    await screen.findByRole("heading", { name: "Page not found" });
    expect(canonicals()).toEqual([]);

    fireEvent.click(
      screen.getByRole("link", { name: "How alert levels work" })
    );
    await screen.findByText("Understanding Close Approach Alerts");
    expect(canonicals()).toEqual([ALERT_LEVELS]);

    fireEvent.click(
      screen.getAllByRole("link", { name: /Back to this week/ })[0]
    );
    await screen.findByText("Command center content");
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
