import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import { blockStorage } from "@/test/blocked-storage";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
  setReducedMotion,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { savedWeek } from "@/test/fixtures/saved-week";
import { box, find, findAll } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import {
  failingCloseApproaches,
  pendingCloseApproaches,
} from "@/test/mocks/close-approaches";
import {
  expectNoPanel,
  findPanel,
  findPassesButton,
  openPasses,
  settled,
} from "@/test/panels";

const aboutButton = () => page.getByRole("button", { name: "About" });

const openAbout = async () => {
  await userEvent.click(aboutButton());
  const panel = await findPanel("About");
  await find(panel.getByRole("radiogroup", { name: "Units" }));
  await settled(panel);
  return panel;
};
/** The tests below open the panel after a page the visitor came from */
const arriveFromAnotherPage = async () => {
  const app = await renderApp("/close-approach-info");
  await find(page.getByText("Understanding Close Approach Alerts"));
  await userEvent.click(
    page.getByRole("link", { name: "Back to this week" }).elements()[0]
  );
  await findPassesButton();
  return app;
};

describe("Command center panels", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    await page.viewport(...DESKTOP);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    localStorage.clear();
    await page.viewport(414, 896);
  });

  describe("All passes", () => {
    it("lists every tracked pass by UTC day", async () => {
      await renderApp();
      await userEvent.click(await findPassesButton());

      const panel = await findPanel("All passes");
      const days = await findAll(panel.getByRole("heading", { level: 3 }));
      expect(days.map((day) => day.textContent)).toEqual([
        "Sat, Dec 26",
        "Sun, Dec 27",
        "Mon, Dec 28",
        "Tue, Dec 29",
        "Wed, Dec 30",
        "Thu, Dec 31",
        "Fri, Jan 1",
      ]);
      const rows = panel.getByRole("listitem").elements();
      expect(rows).toHaveLength(34);

      const row = (name: string) =>
        rows.find((item) => item.textContent?.includes(name));
      expect(row("2026 YP")).toHaveTextContent(
        /2026 YP.*Other.*Closest this week.*Dec 27, 10:04 UTC.*1\.4 LD.*0\.0036 AU/
      );
      expect(row("5693 (1993 EA)")).toHaveTextContent(
        /PHA.*Dec 30, 10:19 UTC.*20\.7 LD.*0\.0531 AU/
      );
      await expect
        .element(panel.getByText("Closest this week"))
        .toHaveLength(1);
    });

    it("has no count or list before the week has loaded", async () => {
      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      await renderApp();
      await expect
        .element(page.getByRole("button", { name: /All passes/ }))
        .not.toBeInTheDocument();

      respond();

      await expect.element(await findPassesButton()).toBeVisible();
    });
  });

  describe("About", () => {
    it("says where the data comes from, how old it is and what it covers", async () => {
      await renderApp();
      await findPassesButton();
      const panel = await openAbout();

      await expect
        .element(panel.getByRole("link", { name: "Jet Propulsion Laboratory" }))
        .toHaveAttribute("href", "https://ssd.jpl.nasa.gov/");
      await expect.element(panel).toHaveTextContent("Updated 40m ago");
      await expect.element(panel).toHaveTextContent("within 0.2 AU of Earth");
    });

    it("changes the units of the whole page, and remembers them", async () => {
      const { unmount } = await renderApp();
      const card = await find(
        page.getByRole("region", {
          name: "Close approach alert",
        })
      );
      await expect.element(card).toHaveTextContent("41.5 km/s");
      const panel = await openAbout();

      await userEvent.click(panel.getByText("Imperial"));

      await expect.element(card).toHaveTextContent("25.8 mi/s");
      await unmount();
      await renderApp();
      await expect
        .element(page.getByRole("region", { name: "Close approach alert" }))
        .toHaveTextContent("25.8 mi/s");
    });

    it("changes the units when storage is blocked", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      blockStorage();
      await renderApp();
      const card = await find(
        page.getByRole("region", {
          name: "Close approach alert",
        })
      );
      const panel = await openAbout();

      await userEvent.click(panel.getByText("Imperial"));

      await expect.element(card).toHaveTextContent("25.8 mi/s");
    });

    it("opens without an age when the week couldn't load", async () => {
      worker.use(failingCloseApproaches());
      await renderApp();
      await find(page.getByText(/isn't available/));
      const panel = await openAbout();

      await expect.element(panel).toHaveTextContent("within 0.2 AU of Earth");
      await expect.element(panel).not.toHaveTextContent("Updated");
    });
  });

  describe("on desktop", () => {
    it("open in a drawer on the right, between the header and the timeline", async () => {
      await renderApp();
      const panel = await openPasses();

      expect(box(panel).right).toBe(DESKTOP[0]);
      expect(box(panel).width).toBe(440);
      expect(box(panel).top).toBeCloseTo(
        box(page.getByRole("banner")).bottom,
        0
      );
      expect(box(panel).bottom).toBeCloseTo(
        box(page.getByRole("group", { name: "Timeline" })).top,
        0
      );
    });

    it("leave the rest of the page usable", async () => {
      await renderApp();
      await openPasses();

      await userEvent.click(
        await find(page.getByRole("img", { name: /asteroids passing Earth/ }))
      );
      await userEvent.click(aboutButton());

      await expect.element(await findPanel("About")).toBeVisible();
      await expect.element(page.getByRole("dialog")).toHaveLength(1);
      await expect
        .element(page.getByRole("heading", { name: "About" }))
        .toHaveFocus();
      await expect
        .element(aboutButton())
        .toHaveAttribute("aria-expanded", "true");

      await userEvent.click(aboutButton());
      await expectNoPanel();
    });

    it("leave the focus alone when it has moved to the page", async () => {
      await renderApp();
      await openPasses();
      const link = page.getByRole("link", { name: "GitHub" });
      link.element().focus();

      await userEvent.keyboard("{Escape}");

      await expectNoPanel();
      await expect.element(link).toHaveFocus();
    });
  });

  describe("on a phone", () => {
    beforeEach(() => page.viewport(...MOBILE));

    it("open in a sheet that covers the page", async () => {
      await renderApp();
      const panel = await openPasses();

      expect(box(panel).width).toBe(MOBILE[0]);
      expect(box(panel).bottom).toBe(MOBILE[1]);
      expect(box(panel).height).toBeGreaterThan(MOBILE[1] - 40);
    });

    it("open in a centered sheet at most 640px wide", async () => {
      await page.viewport(1000, 800);
      await renderApp();
      const panel = await openPasses();

      expect(box(panel).width).toBe(640);
      expect(box(panel).left).toBe(180);
    });

    it("close when the sheet is pulled down by its bar", async () => {
      await renderApp();
      const panel = await openPasses();

      await userEvent.dragAndDrop(
        panel.getByTestId("sheet-bar"),
        panel.getByRole("group", { name: "Content" }),
        { sourcePosition: { x: 60, y: 20 }, targetPosition: { x: 60, y: 400 } }
      );

      await expectNoPanel();
      await expect.element(await findPassesButton()).toHaveFocus();
    });

    it("fit the header on the narrowest phones", async () => {
      await page.viewport(320, 640);
      await renderApp();
      await findPassesButton();

      expect(document.documentElement.scrollWidth).toBe(320);
      expect(box(aboutButton()).right).toBeLessThanOrEqual(320);
      expect(box(await findPassesButton()).height).toBe(44);
    });
  });

  describe.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])("on $layout", ({ viewport }) => {
    beforeEach(() => page.viewport(...viewport));

    it("move the focus in, and return it when closed", async () => {
      await renderApp();
      const opener = await findPassesButton();
      opener.element().focus();
      await userEvent.keyboard("{Enter}");
      const panel = await findPanel("All passes");
      await expect
        .element(panel.getByRole("heading", { name: "All passes" }))
        .toHaveFocus();

      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      await expect.element(opener).toHaveFocus();

      const about = await openAbout();
      await userEvent.click(about.getByRole("button", { name: "Close" }));
      await expectNoPanel();
      await expect.element(aboutButton()).toHaveFocus();
    });

    it("close with Back, and stay on the page", async () => {
      const { goBack } = await arriveFromAnotherPage();
      await openPasses();

      await goBack();

      await expectNoPanel();
      const opener = await findPassesButton();
      await expect.element(opener).toHaveFocus();
    });

    it("leave no step behind when closed another way", async () => {
      const { goBack } = await arriveFromAnotherPage();
      await openPasses();
      await userEvent.keyboard("{Escape}{Escape}");
      await expectNoPanel();
      await expect.element(await findPassesButton()).toBeVisible();

      await goBack();

      await find(page.getByText("Understanding Close Approach Alerts"));
    });

    it("slide away when closed", async () => {
      await renderApp();
      const panel = await openPasses();

      await userEvent.keyboard("{Escape}");

      await expect.element(panel).toHaveAttribute("data-state", "closed");
      await expect.element(panel).toBeInTheDocument();
      expect(panel.element().getAnimations()).not.toEqual([]);
      await expectNoPanel();
    });

    it("scroll by themselves, not with the page", async () => {
      await renderApp();
      const panel = await openPasses();
      const last = panel.getByRole("listitem").elements().at(-1)!;
      expect(box(last).top).toBeGreaterThan(viewport[1]);

      last.scrollIntoView();

      expect(box(last).bottom).toBeLessThanOrEqual(viewport[1]);
      expect(window.scrollY).toBe(0);
      expect(document.documentElement.scrollHeight).toBe(viewport[1]);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    });

    it("open and close instantly with reduced motion", async () => {
      await setReducedMotion(true);
      await renderApp();
      const panel = await openPasses();

      const seconds = (value: string) => parseFloat(value);
      const { animationDuration, transitionDuration } = getComputedStyle(
        panel.element()
      );
      expect(seconds(animationDuration)).toBeLessThan(0.001);
      expect(seconds(transitionDuration)).toBeLessThan(0.001);
    });

    it("have a text contrast of at least 4.5:1", async () => {
      await renderApp();
      await openPasses();
      expect(findLowContrastText()).toEqual([]);

      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      await openAbout();
      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("stay open when the layout changes at 1100px", async () => {
    await renderApp();
    await openAbout();

    await page.viewport(...MOBILE);

    const sheet = await findPanel("About");
    await expect.poll(() => box(sheet).width).toBe(MOBILE[0]);
    await expect.element(page.getByRole("dialog")).toHaveLength(1);
  });
});
