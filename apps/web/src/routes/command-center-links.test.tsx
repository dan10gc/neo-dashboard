import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { savedWeek } from "@/test/fixtures/saved-week";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
} from "@/test/mocks/close-approaches";
import {
  button,
  expectNoPanel,
  findDetails,
  findPanel,
  findPassesButton,
  openAsteroid,
  openPasses,
  row,
} from "@/test/panels";

const OTHER_PAGE = "/close-approach-info";
const findOtherPage = () =>
  screen.findByText("Understanding Close Approach Alerts");

/** Follows a link from another page, so Back has somewhere to leave to */
const arriveFromLink = async (address: string) => {
  const app = renderApp(OTHER_PAGE);
  await findOtherPage();
  await app.followLink(address);
  return app;
};

const SHARED_LINK = `${window.location.origin}/?asteroid=2026-YP`;
/** Replaces the browser's own, which only some systems have */
const mockShare = (share: Navigator["share"] | undefined) => {
  const mock = share && vi.fn(share);
  Object.defineProperty(navigator, "share", { value: mock, configurable: true });
  return mock;
};

const NOT_IN_WEEK = /2026 AB12 isn't in this week's passes\. Its pass may have ended, or it may have a new name\./;
const findMessage = async () => {
  const panel = await findPanel("Asteroid 2026 AB12");
  await within(panel).findByText(/may have a new name/);
  return panel;
};

describe("Command center links", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(() => setLanguage("en-US"));
  afterEach(async () => {
    vi.restoreAllMocks();
    // Hides the browser's own again, where it has one
    Reflect.deleteProperty(navigator, "share");
    await page.viewport(414, 896);
  });

  describe.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
  ])("on $layout", ({ viewport }) => {
    beforeEach(() => page.viewport(...viewport));

    it.each([
      { address: "/?asteroid=2026-YP", name: "2026 YP" },
      { address: "/?asteroid=2026-yp", name: "2026 YP" },
      { address: "/?asteroid=5693", name: "5693 (1993 EA)" },
    ])("open the asteroid at $address", async ({ address, name }) => {
      renderApp(address);

      expect(await findDetails(name)).toBeVisible();
    });

    it("close to the page without the asteroid, and leave with Back", async () => {
      const { address, goBack } = await arriveFromLink(
        "/?asteroid=2026-YP&ref=chat"
      );
      const panel = await findDetails("2026 YP");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");
      expect(address()).toBe("/?asteroid=2026-YD&ref=chat");

      await userEvent.keyboard("{Escape}{Escape}");

      await expectNoPanel();
      expect(address()).toBe("/?ref=chat");
      const opener = await findPassesButton();
      await waitFor(() => expect(opener).toHaveFocus());
      await goBack();
      await findOtherPage();
    });

    it("leave with Back while the asteroid is open", async () => {
      const { goBack } = await arriveFromLink("/?asteroid=2026-YP");
      await findDetails("2026 YP");

      await goBack();

      await findOtherPage();
    });

    it("are in the address of an asteroid from the list, until Back", async () => {
      const { address, goBack } = renderApp();
      const panel = await openAsteroid("2026 YP");
      expect(address()).toBe("/?asteroid=2026-YP");
      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");
      expect(address()).toBe("/?asteroid=2026-YD");

      await goBack();
      await findPanel("All passes");
      expect(address()).toBe("/");

      await goBack();
      await expectNoPanel();
      expect(address()).toBe("/");
    });

    it("close an asteroid from the list, and the list", async () => {
      const { address, goBack } = await arriveFromLink("/");
      const panel = await openAsteroid("2026 YP");

      await userEvent.click(button(panel, "Close"));

      await expectNoPanel();
      expect(address()).toBe("/");
      await goBack();
      await findOtherPage();
    });

    it("say when the asteroid isn't in the week, and lead to the list", async () => {
      const { address, goBack } = await arriveFromLink("/?asteroid=2026-ab12");
      const panel = await findMessage();
      expect(panel).toHaveTextContent(NOT_IN_WEEK);
      expect(
        within(panel).getByRole("link", { name: "2026 AB12 at JPL" })
      ).toHaveAttribute(
        "href",
        "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2026%20AB12"
      );
      expect(
        within(panel).queryByRole("button", { name: /asteroid$/ })
      ).toBeNull();

      await userEvent.click(button(panel, "See this week's passes"));

      const list = await findPanel("All passes");
      expect(address()).toBe("/");
      await userEvent.click(
        await within(list).findByRole("button", { name: /^2026 YP / })
      );
      await findDetails("2026 YP");
      await goBack();
      await findPanel("All passes");
      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
      expect(address()).toBe("/");
      await goBack();
      await findOtherPage();
    });

    it("share with the device's menu", async () => {
      const share = mockShare(async () => {});
      const writeText = vi.spyOn(navigator.clipboard, "writeText");
      renderApp("/?asteroid=2026-yp&ref=chat");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(share).toHaveBeenCalledExactlyOnceWith({
        title: "2026 YP",
        url: SHARED_LINK,
      });
      expect(writeText).not.toHaveBeenCalled();
      expect(panel).not.toHaveTextContent("Link copied");
    });

    it("are copied where there is no share menu, announced once", async () => {
      mockShare(undefined);
      const writeText = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockResolvedValue();
      renderApp("/?asteroid=2026-yp&ref=chat");
      const panel = await findDetails("2026 YP");
      expect(within(panel).getByRole("status")).toBeEmptyDOMElement();

      await userEvent.click(button(panel, "Share"));

      expect(await within(panel).findByText("Link copied")).toBeVisible();
      expect(within(panel).getByRole("status")).toHaveTextContent("Link copied");
      expect(screen.getAllByText("Link copied")).toHaveLength(1);
      expect(writeText).toHaveBeenCalledExactlyOnceWith(SHARED_LINK);

      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");
      expect(panel).not.toHaveTextContent("Link copied");
    });

    it.each([
      "<script>alert(1)</script>",
      "javascript:alert(1)",
      "https://example.com",
      "//example.com",
      "2026-YP/../x",
      "2026-YP is about to hit Earth",
      "9".repeat(2000),
    ])("ignore text that isn't a designation: %s", async (text) => {
      renderApp(`/?${new URLSearchParams({ asteroid: text })}`);
      await findPassesButton();

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.body).not.toHaveTextContent(text);
      expect(await openPasses()).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
    });

    it("show the usual message without data, and open with Try again", async () => {
      worker.use(failingCloseApproaches());
      renderApp("/?asteroid=2026-YP");
      await screen.findByText("Asteroid data isn't available right now");
      expect(screen.queryByRole("dialog")).toBeNull();

      worker.use(closeApproaches(savedWeek));
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(await findDetails("2026 YP")).toBeVisible();
    });
  });

  describe("sharing", () => {
    it("does nothing more when the visitor closes the menu", async () => {
      mockShare(() => Promise.reject(new DOMException("", "AbortError")));
      const writeText = vi.spyOn(navigator.clipboard, "writeText");
      renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(writeText).not.toHaveBeenCalled();
      expect(within(panel).getByRole("status")).toBeEmptyDOMElement();
    });

    it("copies the link when the menu fails", async () => {
      mockShare(() => Promise.reject(new DOMException("", "NotAllowedError")));
      vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(await within(panel).findByText("Link copied")).toBeVisible();
    });

    it("says when the link couldn't be copied", async () => {
      mockShare(undefined);
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error());
      renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(
        await within(panel).findByText("Couldn't copy the link")
      ).toBeVisible();
    });
  });

  describe("when the data changes", () => {
    const HOUR = 60 * 60 * 1000;
    const jumpTo = (now: number) => {
      vi.setSystemTime(now);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    };
    beforeEach(async () => {
      await page.viewport(...DESKTOP);
      vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    });

    it("say so when newer data no longer has the open asteroid", async () => {
      const { goBack } = renderApp();
      await userEvent.click(await findPassesButton());
      await userEvent.click(
        await screen.findByRole("button", { name: /^2026 YP / })
      );
      await screen.findByRole("heading", { level: 3, name: "2026 YP" });
      worker.use(
        closeApproaches({
          ...savedWeek,
          passes: savedWeek.passes.filter(
            ({ designation }) => designation !== "2026 YP"
          ),
        })
      );

      act(() => {
        vi.advanceTimersByTime(HOUR);
      });

      const panel = await findPanel("Asteroid 2026 YP");
      await userEvent.click(
        await within(panel).findByRole("button", {
          name: "See this week's passes",
        })
      );
      await findPanel("All passes");
      await goBack();
      await expectNoPanel();
    });

    it("give an earlier week's dates", async () => {
      renderApp("/?asteroid=2026-AB12", Date.parse("2026-12-27T07:00:00Z"));
      const panel = await findMessage();

      expect(panel).toHaveTextContent(
        "2026 AB12 isn't in the passes for Dec 26 – Jan 1. Its pass may be on another date, or it may have a new name."
      );
      expect(panel).not.toHaveTextContent("this week");
      expect(button(panel, "See the passes for Dec 26 – Jan 1")).toBeVisible();
    });

    it("close for good when the week ends", async () => {
      const { address } = renderApp("/?asteroid=2026-YP");
      await screen.findByRole("heading", { level: 3, name: "2026 YP" });
      worker.use(failingCloseApproaches());

      jumpTo(Date.parse("2027-01-02T00:00:00Z"));

      await screen.findByText("Asteroid data isn't available right now");
      await expectNoPanel();
      expect(address()).toBe("/");
    });
  });

  describe("under another panel", () => {
    beforeEach(() => page.viewport(...DESKTOP));

    it.each(["All passes", "About"])(
      "return with Back from %s",
      async (title) => {
        const { address, goBack } = await arriveFromLink("/?asteroid=2026-YP");
        await findDetails("2026 YP");

        await userEvent.click(
          screen.getByRole("button", { name: new RegExp(`^${title}`) })
        );
        await findPanel(title);
        expect(address()).toBe("/");
        await goBack();

        expect(await findDetails("2026 YP")).toBeVisible();
        await goBack();
        await findOtherPage();
      }
    );

    it("stay hidden while About closes, which returns the focus", async () => {
      const { address } = await arriveFromLink("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      const about = screen.getByRole("button", { name: "About" });
      await userEvent.click(about);
      const panel = await findPanel("About");
      const titles = new Set<string | null>();
      const observer = new MutationObserver(() =>
        titles.add(within(panel).getByRole("heading", { level: 2 }).textContent)
      );
      observer.observe(panel, { childList: true, subtree: true, attributes: true });

      await userEvent.click(button(panel, "Close"));

      await expectNoPanel();
      observer.disconnect();
      expect([...titles]).toEqual(["About"]);
      await waitFor(() => expect(about).toHaveFocus());
      expect(address()).toBe("/");
    });

    it("open after About when the data loads late", async () => {
      worker.use(failingCloseApproaches());
      renderApp("/?asteroid=2026-YP");
      await screen.findByText("Asteroid data isn't available right now");
      await userEvent.click(screen.getByRole("button", { name: "About" }));
      await userEvent.click(button(await findPanel("About"), "Close"));
      await expectNoPanel();

      worker.use(closeApproaches(savedWeek));
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(await findDetails("2026 YP")).toBeVisible();
    });

    it("don't put the list on top of itself", async () => {
      const { goBack } = await arriveFromLink("/?asteroid=2026-AB12");
      await userEvent.click(
        button(await findMessage(), "See this week's passes")
      );
      await findPanel("All passes");
      await userEvent.click(screen.getByRole("button", { name: "About" }));
      await findPanel("About");

      await userEvent.click(await findPassesButton());
      await findPanel("All passes");
      await goBack();

      await findOtherPage();
    });

    it("close with it, and leave with Back", async () => {
      const { address, goBack } = await arriveFromLink("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      const list = await openPasses();
      await userEvent.click(row(list, "2026 YD"));
      await findDetails("2026 YD");

      await userEvent.keyboard("{Escape}");

      await expectNoPanel();
      await waitFor(() => expect(address()).toBe("/"));
      await goBack();
      await findOtherPage();
    });
  });
});
