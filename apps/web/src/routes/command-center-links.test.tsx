import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { act } from "@/test/events";
import { savedWeek } from "@/test/fixtures/saved-week";
import { find } from "@/test/locators";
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
  find(page.getByText("Understanding Close Approach Alerts"));

/** Follows a link from another page, so Back has somewhere to leave to */
const arriveFromLink = async (address: string) => {
  const app = await renderApp(OTHER_PAGE);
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
  await find(panel.getByText(/may have a new name/));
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
      await renderApp(address);

      await expect.element(await findDetails(name)).toBeVisible();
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
      await expect.element(opener).toHaveFocus();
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
      const { address, goBack } = await renderApp();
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
      await expect.element(panel).toHaveTextContent(NOT_IN_WEEK);
      await expect
        .element(panel.getByRole("link", { name: "2026 AB12 at JPL" }))
        .toHaveAttribute(
          "href",
          "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2026%20AB12"
        );
      await expect
        .element(panel.getByRole("button", { name: /asteroid$/ }))
        .not.toBeInTheDocument();

      await userEvent.click(button(panel, "See this week's passes"));

      const list = await findPanel("All passes");
      expect(address()).toBe("/");
      await userEvent.click(
        await find(list.getByRole("button", { name: /^2026 YP / }))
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
      await renderApp("/?asteroid=2026-yp&ref=chat");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(share).toHaveBeenCalledExactlyOnceWith({
        title: "2026 YP",
        url: SHARED_LINK,
      });
      expect(writeText).not.toHaveBeenCalled();
      await expect.element(panel).not.toHaveTextContent("Link copied");
    });

    it("are copied where there is no share menu, announced once", async () => {
      mockShare(undefined);
      const writeText = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockResolvedValue();
      await renderApp("/?asteroid=2026-yp&ref=chat");
      const panel = await findDetails("2026 YP");
      await expect.element(panel.getByRole("status")).toBeEmptyDOMElement();

      await userEvent.click(button(panel, "Share"));

      await expect.element(panel.getByText("Link copied")).toBeVisible();
      await expect
        .element(panel.getByRole("status"))
        .toHaveTextContent("Link copied");
      await expect.element(page.getByText("Link copied")).toHaveLength(1);
      expect(writeText).toHaveBeenCalledExactlyOnceWith(SHARED_LINK);

      await userEvent.click(button(panel, "Next asteroid"));
      await findDetails("2026 YD");
      await expect.element(panel).not.toHaveTextContent("Link copied");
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
      await renderApp(`/?${new URLSearchParams({ asteroid: text })}`);
      await findPassesButton();

      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      await expect.element(document.body).not.toHaveTextContent(text);
      await expect.element(await openPasses()).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await expectNoPanel();
    });

    it("show the usual message without data, and open with Try again", async () => {
      worker.use(failingCloseApproaches());
      await renderApp("/?asteroid=2026-YP");
      await find(page.getByText("Asteroid data isn't available right now"));
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

      worker.use(closeApproaches(savedWeek));
      await userEvent.click(page.getByRole("button", { name: "Try again" }));

      await expect.element(await findDetails("2026 YP")).toBeVisible();
    });
  });

  describe("sharing", () => {
    it("does nothing more when the visitor closes the menu", async () => {
      mockShare(() => Promise.reject(new DOMException("", "AbortError")));
      const writeText = vi.spyOn(navigator.clipboard, "writeText");
      await renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      expect(writeText).not.toHaveBeenCalled();
      await expect.element(panel.getByRole("status")).toBeEmptyDOMElement();
    });

    it("copies the link when the menu fails", async () => {
      mockShare(() => Promise.reject(new DOMException("", "NotAllowedError")));
      vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      await renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      await expect.element(panel.getByText("Link copied")).toBeVisible();
    });

    it("says when the link couldn't be copied", async () => {
      mockShare(undefined);
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error());
      await renderApp("/?asteroid=2026-YP");
      const panel = await findDetails("2026 YP");

      await userEvent.click(button(panel, "Share"));

      await expect
        .element(panel.getByText("Couldn't copy the link"))
        .toBeVisible();
    });
  });

  describe("when the data changes", () => {
    const HOUR = 60 * 60 * 1000;
    const jumpTo = async (now: number) => {
      vi.setSystemTime(now);
      await act(() => {
        vi.advanceTimersByTime(1000);
      });
    };
    beforeEach(async () => {
      await page.viewport(...DESKTOP);
      vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    });

    it("say so when newer data no longer has the open asteroid", async () => {
      const { goBack } = await renderApp();
      await userEvent.click(await findPassesButton());
      await userEvent.click(
        await find(page.getByRole("button", { name: /^2026 YP / }))
      );
      await find(page.getByRole("heading", { level: 3, name: "2026 YP" }));
      worker.use(
        closeApproaches({
          ...savedWeek,
          passes: savedWeek.passes.filter(
            ({ designation }) => designation !== "2026 YP"
          ),
        })
      );

      await act(() => {
        vi.advanceTimersByTime(HOUR);
      });

      const panel = await findPanel("Asteroid 2026 YP");
      await userEvent.click(
        await find(
          panel.getByRole("button", {
            name: "See this week's passes",
          })
        )
      );
      await findPanel("All passes");
      await goBack();
      await expectNoPanel();
    });

    it("give an earlier week's dates", async () => {
      await renderApp(
        "/?asteroid=2026-AB12",
        Date.parse("2026-12-27T07:00:00Z")
      );
      const panel = await findMessage();

      await expect
        .element(panel)
        .toHaveTextContent(
          "2026 AB12 isn't in the passes for Dec 26 – Jan 1. Its pass may be on another date, or it may have a new name."
        );
      await expect.element(panel).not.toHaveTextContent("this week");
      await expect
        .element(button(panel, "See the passes for Dec 26 – Jan 1"))
        .toBeVisible();
    });

    it("close for good when the week ends", async () => {
      const { address } = await renderApp("/?asteroid=2026-YP");
      await find(page.getByRole("heading", { level: 3, name: "2026 YP" }));
      worker.use(failingCloseApproaches());

      await jumpTo(Date.parse("2027-01-02T00:00:00Z"));

      await find(page.getByText("Asteroid data isn't available right now"));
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
          page.getByRole("button", { name: new RegExp(`^${title}`) })
        );
        await findPanel(title);
        expect(address()).toBe("/");
        await goBack();

        await expect.element(await findDetails("2026 YP")).toBeVisible();
        await goBack();
        await findOtherPage();
      }
    );

    it("stay hidden while About closes, which returns the focus", async () => {
      const { address } = await arriveFromLink("/?asteroid=2026-YP");
      await findDetails("2026 YP");
      const about = page.getByRole("button", { name: "About" });
      await userEvent.click(about);
      const panel = await findPanel("About");
      const title = panel.getByRole("heading", { level: 2 }).element();
      const titles = new Set<string | null>();
      const observer = new MutationObserver(() =>
        titles.add(title.textContent)
      );
      observer.observe(panel.element(), {
        childList: true,
        subtree: true,
        attributes: true,
      });

      await userEvent.click(button(panel, "Close"));

      await expectNoPanel();
      observer.disconnect();
      expect([...titles]).toEqual(["About"]);
      await expect.element(about).toHaveFocus();
      expect(address()).toBe("/");
    });

    it("open after About when the data loads late", async () => {
      worker.use(failingCloseApproaches());
      await renderApp("/?asteroid=2026-YP");
      await find(page.getByText("Asteroid data isn't available right now"));
      await userEvent.click(page.getByRole("button", { name: "About" }));
      await userEvent.click(button(await findPanel("About"), "Close"));
      await expectNoPanel();

      worker.use(closeApproaches(savedWeek));
      await userEvent.click(page.getByRole("button", { name: "Try again" }));

      await expect.element(await findDetails("2026 YP")).toBeVisible();
    });

    it("don't put the list on top of itself", async () => {
      const { goBack } = await arriveFromLink("/?asteroid=2026-AB12");
      await userEvent.click(
        button(await findMessage(), "See this week's passes")
      );
      await findPanel("All passes");
      await userEvent.click(page.getByRole("button", { name: "About" }));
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
      await expect.poll(() => address()).toBe("/");
      await goBack();
      await findOtherPage();
    });
  });
});
