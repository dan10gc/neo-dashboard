import { act, screen, waitFor, within } from "@testing-library/react";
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
import { worker } from "@/test/mocks/browser";
import {
  failingCloseApproaches,
  pendingCloseApproaches,
} from "@/test/mocks/close-approaches";

const findPassesButton = () =>
  screen.findByRole("button", { name: "All passes · 34" });
const aboutButton = () => screen.getByRole("button", { name: "About" });
const findPanel = (name: string) => screen.findByRole("dialog", { name });
const expectNoPanel = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
const box = (element: Element) => element.getBoundingClientRect();
/** Waits until a panel has finished sliding */
const settled = (element: Element) =>
  waitFor(() => expect(element.getAnimations()).toEqual([]));

const openPasses = async () => {
  await userEvent.click(await findPassesButton());
  const panel = await findPanel("All passes");
  await within(panel).findAllByRole("listitem");
  await settled(panel);
  return panel;
};
const openAbout = async () => {
  await userEvent.click(aboutButton());
  const panel = await findPanel("About");
  await within(panel).findByRole("radiogroup", { name: "Units" });
  await settled(panel);
  return panel;
};
/** The tests below open the panel after a page the visitor came from */
const arriveFromAnotherPage = async () => {
  const app = renderApp("/close-approach-info");
  await screen.findByText("Understanding Close Approach Alerts");
  await userEvent.click(
    screen.getAllByRole("link", { name: "Back to this week" })[0]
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
      renderApp();
      await userEvent.click(await findPassesButton());

      const panel = await findPanel("All passes");
      const days = await within(panel).findAllByRole("heading", { level: 3 });
      expect(days.map((day) => day.textContent)).toEqual([
        "Sat, Dec 26",
        "Sun, Dec 27",
        "Mon, Dec 28",
        "Tue, Dec 29",
        "Wed, Dec 30",
        "Thu, Dec 31",
        "Fri, Jan 1",
      ]);
      const rows = within(panel).getAllByRole("listitem");
      expect(rows).toHaveLength(34);

      const row = (name: string) =>
        rows.find((item) => item.textContent?.includes(name));
      expect(row("2026 YP")).toHaveTextContent(
        /2026 YP.*Other.*Closest this week.*Dec 27, 10:04 UTC.*1\.4 LD.*0\.0036 AU/
      );
      expect(row("5693 (1993 EA)")).toHaveTextContent(
        /PHA.*Dec 30, 10:19 UTC.*20\.7 LD.*0\.0531 AU/
      );
      expect(within(panel).getAllByText("Closest this week")).toHaveLength(1);
    });

    it("has no count or list before the week has loaded", async () => {
      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      renderApp();
      expect(screen.queryByRole("button", { name: /All passes/ })).toBeNull();

      respond();

      expect(await findPassesButton()).toBeVisible();
    });
  });

  describe("About", () => {
    it("says where the data comes from, how old it is and what it covers", async () => {
      vi.useFakeTimers({
        toFake: ["Date"],
        now: Date.parse(savedWeek.checkedAt) + 40 * 60_000,
      });
      renderApp();
      await findPassesButton();
      const panel = await openAbout();

      expect(
        within(panel).getByRole("link", { name: "Jet Propulsion Laboratory" })
      ).toHaveAttribute("href", "https://ssd.jpl.nasa.gov/");
      expect(panel).toHaveTextContent("Updated 40m ago");
      expect(panel).toHaveTextContent("within 0.2 AU of Earth");
    });

    it("changes the units of the whole page, and remembers them", async () => {
      const { unmount } = renderApp();
      const card = await screen.findByRole("region", {
        name: "Close approach alert",
      });
      expect(card).toHaveTextContent("41.5 km/s");
      const panel = await openAbout();

      await userEvent.click(within(panel).getByText("Imperial"));

      expect(card).toHaveTextContent("25.8 mi/s");
      unmount();
      renderApp();
      expect(
        await screen.findByRole("region", { name: "Close approach alert" })
      ).toHaveTextContent("25.8 mi/s");
    });

    it("changes the units when storage is blocked", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      blockStorage();
      renderApp();
      const card = await screen.findByRole("region", {
        name: "Close approach alert",
      });
      const panel = await openAbout();

      await userEvent.click(within(panel).getByText("Imperial"));

      expect(card).toHaveTextContent("25.8 mi/s");
    });

    it("opens without an age when the week couldn't load", async () => {
      worker.use(failingCloseApproaches());
      renderApp();
      await screen.findByText(/couldn't load/);
      const panel = await openAbout();

      expect(panel).toHaveTextContent("within 0.2 AU of Earth");
      expect(panel).not.toHaveTextContent("Updated");
    });
  });

  describe("on desktop", () => {
    it("open in a drawer on the right, between the header and the footer", async () => {
      renderApp();
      const panel = await openPasses();

      expect(box(panel).right).toBe(DESKTOP[0]);
      expect(box(panel).width).toBe(440);
      expect(box(panel).top).toBeCloseTo(
        box(screen.getByRole("banner")).bottom,
        0
      );
      expect(box(panel).bottom).toBeCloseTo(
        box(screen.getByRole("contentinfo")).top,
        0
      );
    });

    it("leave the rest of the page usable", async () => {
      renderApp();
      await openPasses();

      await userEvent.click(screen.getByRole("status"));
      await userEvent.click(aboutButton());

      expect(await findPanel("About")).toBeVisible();
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
      expect(screen.getByRole("heading", { name: "About" })).toHaveFocus();
      expect(aboutButton()).toHaveAttribute("aria-expanded", "true");

      await userEvent.click(aboutButton());
      await expectNoPanel();
    });

    it("leave the focus alone when it has moved to the page", async () => {
      renderApp();
      await openPasses();
      const link = screen.getByRole("link", { name: "GitHub" });
      act(() => link.focus());

      await userEvent.keyboard("{Escape}");

      await expectNoPanel();
      expect(link).toHaveFocus();
    });
  });

  describe("on a phone", () => {
    beforeEach(() => page.viewport(...MOBILE));

    it("open in a sheet that covers the page", async () => {
      renderApp();
      const panel = await openPasses();

      expect(box(panel).width).toBe(MOBILE[0]);
      expect(box(panel).bottom).toBe(MOBILE[1]);
      expect(box(panel).height).toBeGreaterThan(MOBILE[1] - 40);
    });

    it("open in a centered sheet at most 640px wide", async () => {
      await page.viewport(1000, 800);
      renderApp();
      const panel = await openPasses();

      expect(box(panel).width).toBe(640);
      expect(box(panel).left).toBe(180);
    });

    it("close when the sheet is pulled down by its bar", async () => {
      renderApp();
      const panel = await openPasses();

      await userEvent.dragAndDrop(
        within(panel).getByTestId("sheet-bar"),
        within(panel).getByRole("group", { name: "Content" }),
        { sourcePosition: { x: 60, y: 20 }, targetPosition: { x: 60, y: 400 } }
      );

      await expectNoPanel();
      expect(await findPassesButton()).toHaveFocus();
    });

    it("fit the header on the narrowest phones", async () => {
      await page.viewport(320, 640);
      renderApp();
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
      renderApp();
      const opener = await findPassesButton();
      act(() => opener.focus());
      await userEvent.keyboard("{Enter}");
      const panel = await findPanel("All passes");
      await waitFor(() =>
        expect(
          within(panel).getByRole("heading", { name: "All passes" })
        ).toHaveFocus()
      );

      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      await waitFor(() => expect(opener).toHaveFocus());

      const about = await openAbout();
      await userEvent.click(within(about).getByRole("button", { name: "Close" }));
      await expectNoPanel();
      await waitFor(() => expect(aboutButton()).toHaveFocus());
    });

    it("close with Back, and stay on the page", async () => {
      const { goBack } = await arriveFromAnotherPage();
      await openPasses();

      await goBack();

      await expectNoPanel();
      const opener = await findPassesButton();
      await waitFor(() => expect(opener).toHaveFocus());
    });

    it("leave no step behind when closed another way", async () => {
      const { goBack } = await arriveFromAnotherPage();
      await openPasses();
      await userEvent.keyboard("{Escape}{Escape}");
      await expectNoPanel();
      expect(await findPassesButton()).toBeVisible();

      await goBack();

      await screen.findByText("Understanding Close Approach Alerts");
    });

    it("slide away when closed", async () => {
      renderApp();
      const panel = await openPasses();

      await userEvent.keyboard("{Escape}");

      await waitFor(() => expect(panel).toHaveAttribute("data-state", "closed"));
      expect(panel).toBeInTheDocument();
      expect(panel.getAnimations()).not.toEqual([]);
      await expectNoPanel();
    });

    it("scroll by themselves, not with the page", async () => {
      renderApp();
      const panel = await openPasses();
      const last = within(panel).getAllByRole("listitem").at(-1)!;
      expect(box(last).top).toBeGreaterThan(viewport[1]);

      last.scrollIntoView();

      expect(box(last).bottom).toBeLessThanOrEqual(viewport[1]);
      expect(window.scrollY).toBe(0);
      expect(document.documentElement.scrollHeight).toBe(viewport[1]);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
    });

    it("open and close instantly with reduced motion", async () => {
      await setReducedMotion(true);
      renderApp();
      const panel = await openPasses();

      const seconds = (value: string) => parseFloat(value);
      const { animationDuration, transitionDuration } = getComputedStyle(panel);
      expect(seconds(animationDuration)).toBeLessThan(0.001);
      expect(seconds(transitionDuration)).toBeLessThan(0.001);
    });

    it("have a text contrast of at least 4.5:1", async () => {
      renderApp();
      await openPasses();
      expect(findLowContrastText()).toEqual([]);

      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      await openAbout();
      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("stay open when the layout changes at 1100px", async () => {
    renderApp();
    await openAbout();

    await act(() => page.viewport(...MOBILE));

    const sheet = await findPanel("About");
    await waitFor(() => expect(box(sheet).width).toBe(MOBILE[0]));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });
});
