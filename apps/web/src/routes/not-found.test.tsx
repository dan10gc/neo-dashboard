import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setReducedMotion,
} from "@/test/browser-settings";

vi.mock("./command-center", () => ({
  CommandCenterRoute: () => <p>Command center content</p>,
}));

const TITLE = "NEO Monitor test page";
const LONG_PATH = `/asteroids/${"a-very-long-address".repeat(30)}`;

const heading = () => screen.findByRole("heading", { name: "Page not found" });
const queryHeading = () =>
  screen.queryByRole("heading", { name: "Page not found" });

describe("Page not found", () => {
  resetBrowserSettingsAfterEach();

  // Tests have their own page, so add the tags that index.html has
  let robots: HTMLMetaElement;
  let originalTitle: string;

  beforeEach(() => {
    originalTitle = document.title;
    document.title = TITLE;
    robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "index, follow";
    document.head.append(robots);
  });

  afterEach(async () => {
    robots.remove();
    document.title = originalTitle;
    await page.viewport(414, 896);
  });

  it.each(["/nope", "/asteroids/2019-ok"])(
    "shows the attempted path %s, with the nav and footer",
    async (path) => {
      renderApp(path);

      expect(await heading()).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(screen.getByText(path)).toBeInTheDocument();
      expect(
        screen.getByRole("navigation", { name: "Main" })
      ).toBeInTheDocument();
      expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    }
  );

  it("sets the title and robots tag, and restores them on the command center", async () => {
    renderApp("/nope");
    await heading();
    expect(document.title).toBe("Page not found | NEO Monitor");
    expect(robots.content).toBe("noindex");

    fireEvent.click(screen.getByRole("link", { name: "See this week's asteroids" }));

    expect(await screen.findByText("Command center content")).toBeInTheDocument();
    expect(queryHeading()).toBeNull();
    expect(document.title).toBe(TITLE);
    expect(robots.content).toBe("index, follow");
  });

  it("links to the alert levels page", async () => {
    renderApp("/nope");
    await heading();

    fireEvent.click(
      screen.getByRole("link", { name: "How alert levels work" })
    );

    await screen.findByText("Understanding Close Approach Alerts");
    expect(queryHeading()).toBeNull();
  });

  it.each([
    { path: "/", content: "Command center content" },
    {
      path: "/close-approach-info",
      content: "Understanding Close Approach Alerts",
    },
  ])("doesn't show at $path", async ({ path, content }) => {
    renderApp(path);

    expect(await screen.findByText(content)).toBeInTheDocument();
    expect(queryHeading()).toBeNull();
    expect(document.title).toBe(TITLE);
    expect(robots.content).toBe("index, follow");
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "mobile", viewport: MOBILE },
  ])("wraps a very long address on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    renderApp(LONG_PATH);
    await heading();

    expect(screen.getByText(LONG_PATH)).toBeInTheDocument();
    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
  });

  it("moves the brackets once, or not at all with reduced motion", async () => {
    const { container, unmount } = renderApp("/nope");
    await heading();
    const brackets = () => container.querySelector(".orbit-search")!;
    const [sweep] = brackets().getAnimations();
    expect(sweep.effect?.getTiming()).toMatchObject({
      duration: 2600,
      iterations: 1,
    });
    unmount();

    await setReducedMotion(true);
    const reduced = renderApp("/nope").container.querySelector(
      ".orbit-search"
    )!;
    await Promise.all(reduced.getAnimations().map((a) => a.finished));
    expect(getComputedStyle(reduced).animationDuration).toBe("1e-05s");
    expect(getComputedStyle(reduced).transform).toBe("none");
    expect(within(document.body).getByText("Should be here")).toBeVisible();
  });
});
