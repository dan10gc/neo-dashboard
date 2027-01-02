import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setReducedMotion,
} from "@/test/browser-settings";
import { find } from "@/test/locators";

vi.mock("./command-center", () => ({
  CommandCenterRoute: () => <p>Command center content</p>,
}));

const TITLE = "NEO Monitor test page";
const LONG_PATH = `/asteroids/${"a-very-long-address".repeat(30)}`;

const heading = () => page.getByRole("heading", { name: "Page not found" });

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
      await renderApp(path);

      await expect.element(heading()).toBeInTheDocument();
      await expect
        .element(page.getByRole("heading", { level: 1 }))
        .toHaveLength(1);
      await expect.element(page.getByText(path)).toBeInTheDocument();
      await expect
        .element(page.getByRole("navigation", { name: "Main" }))
        .toBeInTheDocument();
      await expect.element(page.getByRole("contentinfo")).toBeInTheDocument();
    }
  );

  it("sets the title and robots tag, and restores them on the command center", async () => {
    await renderApp("/nope");
    await find(heading());
    expect(document.title).toBe("Page not found | NEO Monitor");
    expect(robots.content).toBe("noindex");

    await userEvent.click(
      page.getByRole("link", { name: "See this week's asteroids" })
    );

    await expect
      .element(page.getByText("Command center content"))
      .toBeInTheDocument();
    await expect.element(heading()).not.toBeInTheDocument();
    await expect.poll(() => document.title).toBe(TITLE);
    expect(robots.content).toBe("index, follow");
  });

  it("links to the alert levels page", async () => {
    await renderApp("/nope");
    await find(heading());

    await userEvent.click(
      page.getByRole("link", { name: "How alert levels work" })
    );

    await find(page.getByText("Understanding Close Approach Alerts"));
    await expect.element(heading()).not.toBeInTheDocument();
  });

  it.each([
    { path: "/", content: "Command center content" },
    {
      path: "/close-approach-info",
      content: "Understanding Close Approach Alerts",
    },
  ])("doesn't show at $path", async ({ path, content }) => {
    await renderApp(path);

    await expect.element(page.getByText(content)).toBeInTheDocument();
    await expect.element(heading()).not.toBeInTheDocument();
    await expect.poll(() => document.title).toBe(TITLE);
    expect(robots.content).toBe("index, follow");
  });

  it.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "mobile", viewport: MOBILE },
  ])("wraps a very long address on $layout", async ({ viewport }) => {
    await page.viewport(...viewport);
    await renderApp(LONG_PATH);
    await find(heading());

    await expect.element(page.getByText(LONG_PATH)).toBeInTheDocument();
    expect(document.documentElement.scrollWidth).toBe(viewport[0]);
  });

  it("moves the brackets once, or not at all with reduced motion", async () => {
    const { container, unmount } = await renderApp("/nope");
    await find(heading());
    const brackets = () => container.querySelector(".orbit-search")!;
    const [sweep] = brackets().getAnimations();
    expect(sweep.effect?.getTiming()).toMatchObject({
      duration: 2600,
      iterations: 1,
    });
    await unmount();

    await setReducedMotion(true);
    const reduced = (await renderApp("/nope")).container.querySelector(
      ".orbit-search"
    )!;
    await Promise.all(reduced.getAnimations().map((a) => a.finished));
    expect(getComputedStyle(reduced).animationDuration).toBe("1e-05s");
    expect(getComputedStyle(reduced).transform).toBe("none");
    await expect.element(page.getByText("Should be here")).toBeVisible();
  });
});
