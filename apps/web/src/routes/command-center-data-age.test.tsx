import { onlineManager } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, NOW, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { act } from "@/test/events";
import { savedWeek } from "@/test/fixtures/saved-week";
import { box, find, findAll } from "@/test/locators";
import { worker } from "@/test/mocks/browser";
import {
  closeApproaches,
  failingCloseApproaches,
  pendingCloseApproaches,
} from "@/test/mocks/close-approaches";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const UNAVAILABLE = "Asteroid data isn't available right now";
const NOTICE =
  "Showing Dec 26 – Jan 1. We couldn't get newer data, so recently found asteroids may be missing.";

/** The saved week was checked on Dec 26 at 17:00 UTC, and ends on Jan 1 */
const SAME_DAY = Date.parse("2026-12-26T21:00:00Z");
const NEXT_DAY = Date.parse("2026-12-27T07:00:00Z");
const ENDED = Date.parse("2027-01-02T00:00:00Z");

const header = () => page.getByRole("banner");
const findCard = () =>
  find(page.getByRole("region", { name: "Close approach alert" }));
const findBar = () => find(page.getByRole("button", { name: /^Alert level/ }));
const findPassesButton = () =>
  find(page.getByRole("button", { name: "All passes · 34" }));
const passesButton = () => page.getByRole("button", { name: /All passes/ });
const tryAgain = () => page.getByRole("button", { name: "Try again" });
const notice = () => page.getByText(/^Showing/);

const expectUnavailable = async () => {
  await expect.element(page.getByText(UNAVAILABLE)).toBeVisible();
  await expect.element(tryAgain()).toBeVisible();
  await expect.element(header()).toHaveTextContent("NEO Monitor");
  await expect.element(header()).not.toHaveTextContent(/\d|updated/i);
  await expect.element(page.getByRole("main")).not.toHaveTextContent(/\d/);
  await expect.element(passesButton()).not.toBeInTheDocument();
  await expect.element(notice()).not.toBeInTheDocument();
};

/** The live region that announces an element's text, if there is one */
const liveRegion = (element: Element) =>
  element.closest("[role=status], [aria-live]");

/** Every text that live regions get from now on */
const recordAnnouncements = () => {
  const announced: string[] = [];
  const observer = new MutationObserver((changes) => {
    // Replacing a text is two changes, but one announcement
    const texts = changes.map(({ target }) => {
      const element = target instanceof Element ? target : target.parentElement;
      return element && liveRegion(element)?.textContent;
    });
    announced.push(...new Set(texts.filter((text) => !!text) as string[]));
  });
  observer.observe(document.body, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  return announced;
};

describe("Command center: the data's age", () => {
  resetBrowserSettingsAfterEach();

  beforeEach(async () => {
    await setLanguage("en-US");
    await page.viewport(...DESKTOP);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    onlineManager.setOnline(true);
    await page.viewport(414, 896);
  });

  const useFakeClock = () =>
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  const passTime = (ms: number) => act(() => {
    vi.advanceTimersByTime(ms);
  });
  /** Moves the clock without the refreshes in between, as without a connection */
  const jumpTo = async (now: number) => {
    vi.setSystemTime(now);
    await passTime(SECOND);
  };

  describe.each([
    { layout: "desktop", viewport: DESKTOP },
    { layout: "a phone", viewport: MOBILE },
    { layout: "the narrowest phones", viewport: [320, 640] as const },
  ])("on $layout", ({ viewport }) => {
    beforeEach(() => page.viewport(...viewport));

    it.each([
      { now: NOW, label: "Updated 40m ago" },
      { now: SAME_DAY, label: "Delayed · updated 4h ago" },
    ])(
      "says $label in the header, without a notice",
      async ({ now, label }) => {
        await renderApp("/", now);
        await findPassesButton();

        const status = header().getByText(label);
        await expect.element(status).toBeVisible();
        expect(box(status).right).toBeLessThanOrEqual(
          box(await findPassesButton()).left
        );
        expect(status.element().scrollWidth).toBeLessThanOrEqual(
          status.element().clientWidth
        );
        expect(document.documentElement.scrollWidth).toBe(viewport[0]);
        await expect.element(notice()).not.toBeInTheDocument();
      }
    );

    it("shows a notice under the header when an earlier week is shown", async () => {
      await renderApp("/", NEXT_DAY);

      const notice = await find(page.getByText(NOTICE));
      await expect
        .element(header())
        .toHaveTextContent("Delayed · updated 14h ago");
      expect(box(notice).top).toBeGreaterThanOrEqual(box(header()).bottom);
      expect(box(page.getByRole("main")).top).toBeGreaterThanOrEqual(
        box(notice).bottom
      );
      expect(document.documentElement.scrollHeight).toBe(viewport[1]);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("wraps the age on the narrowest phones when the font is wide", async () => {
    await page.viewport(320, 640);
    await renderApp("/", NEXT_DAY);
    await findPassesButton();
    const status = header().getByText("Delayed · updated 14h ago");

    status.element().style.letterSpacing = "2px";

    expect(document.documentElement.scrollWidth).toBe(320);
    expect(box(header()).height).toBe(56);
    expect(box(status).bottom).toBeLessThanOrEqual(box(header()).bottom);
    expect(
      box(page.getByRole("heading", { level: 1 })).top
    ).toBeGreaterThanOrEqual(0);
  });

  it("announces the notice when the week arrives", async () => {
    const { handler, respond } = pendingCloseApproaches(savedWeek);
    worker.use(handler);
    await renderApp("/", NEXT_DAY);
    const announced = recordAnnouncements();

    respond();

    await find(page.getByText(NOTICE));
    await expect.poll(() => announced).toContain(NOTICE);
  });

  it("shows no notice in the short wait for a new week", async () => {
    worker.use(
      closeApproaches({ ...savedWeek, checkedAt: "2026-12-26T23:00:00.000Z" })
    );
    await renderApp("/", Date.parse("2026-12-27T00:20:00Z"));

    await expect.element(await findCard()).toHaveTextContent("this week");
    await expect.element(header()).toHaveTextContent("Updated 1h ago");
    await expect.element(notice()).not.toBeInTheDocument();
  });

  describe("with an earlier week", () => {
    it("gives its dates in the card, the list and About's age", async () => {
      await renderApp("/", NEXT_DAY);
      const card = await findCard();
      await expect
        .element(card)
        .toHaveTextContent(
          "Closest potentially hazardous pass during Dec 26 – Jan 1: 5693 (1993 EA)"
        );
      await expect.element(card).not.toHaveTextContent("this week");

      await userEvent.click(await findPassesButton());
      const list = await find(page.getByRole("dialog", { name: "All passes" }));
      await findAll(list.getByRole("listitem"));
      await expect.element(list.getByText("Closest")).toHaveLength(1);
      await expect.element(list).not.toHaveTextContent("this week");

      await userEvent.click(list.getByRole("button", { name: /^2026 YP / }));
      const details = await find(
        page.getByRole("dialog", { name: /^Asteroid/ })
      );
      await expect
        .element(details.getByText("Closest").and(page.getByCss("span")))
        .toBeVisible();
      await expect.element(details).not.toHaveTextContent("this week");

      await userEvent.click(page.getByRole("button", { name: "About" }));
      const about = await find(page.getByRole("dialog", { name: "About" }));
      await expect
        .element(about.getByText("Delayed · updated 14h ago"))
        .toBeVisible();
    });

    it("gives its dates in the bar and its sheet", async () => {
      await page.viewport(...MOBILE);
      worker.use(
        closeApproaches({
          ...savedWeek,
          passes: savedWeek.passes.map((pass) => ({ ...pass, isPha: false })),
        })
      );
      await renderApp("/", NEXT_DAY);
      const bar = await findBar();
      await expect
        .element(bar)
        .toHaveTextContent("1 Routine · no PHAs during Dec 26 – Jan 1");

      await userEvent.click(bar);

      const sheet = await find(
        page.getByRole("dialog", {
          name: "Alert level for Dec 26 – Jan 1",
        })
      );
      await expect
        .element(sheet)
        .toHaveTextContent(
          "No potentially hazardous asteroids pass Earth during Dec 26 – Jan 1."
        );
      await expect.element(sheet).not.toHaveTextContent("this week");
    });
  });

  describe("when there is no data to show", () => {
    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "a phone", viewport: MOBILE },
    ])(
      "says so when the saved week has ended, on $layout",
      async ({ viewport }) => {
        await page.viewport(...viewport);
        await renderApp("/", ENDED);
        const announced = recordAnnouncements();

        await expectUnavailable();
        await expect.poll(() => announced).toEqual([UNAVAILABLE]);
        expect(findLowContrastText()).toEqual([]);
      }
    );

    it("loads with Try again, which keeps the focus until then", async () => {
      worker.use(failingCloseApproaches());
      await renderApp();
      await expectUnavailable();

      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      await userEvent.click(tryAgain());

      await expect.element(page.getByText(/^Loading/)).toBeVisible();
      await expect.element(tryAgain()).toHaveFocus();
      await expect
        .element(page.getByTestId("alert-placeholder"))
        .not.toBeInTheDocument();

      respond();

      await expect.element(await findCard()).toBeVisible();
      await expect
        .element(page.getByRole("button", { name: "Try again" }))
        .not.toBeInTheDocument();
    });

    it("says so again when Try again fails", async () => {
      worker.use(failingCloseApproaches());
      await renderApp();
      await expectUnavailable();
      const announced = recordAnnouncements();

      await userEvent.click(tryAgain());

      await expect.poll(() => announced.at(-1)).toBe(UNAVAILABLE);
      expect(announced).toHaveLength(2);
      expect(announced[0]).toMatch(/^Loading/);
    });

    it("closes an asteroid's details, and the list under them", async () => {
      useFakeClock();
      const { goBack } = await renderApp("/close-approach-info");
      await find(page.getByText("Understanding Close Approach Alerts"));
      await userEvent.click(
        page.getByRole("link", { name: "Back to this week" }).elements()[0]
      );
      await userEvent.click(await findPassesButton());
      await userEvent.click(
        await find(page.getByRole("button", { name: /^2026 YP / }))
      );
      await find(page.getByRole("dialog", { name: "Asteroid 2026 YP" }));
      worker.use(failingCloseApproaches());

      await jumpTo(ENDED);

      await expectUnavailable();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      await goBack();
      await find(page.getByText("Understanding Close Approach Alerts"));
    });

    it("closes the list for good, and leaves About usable", async () => {
      useFakeClock();
      await renderApp();
      await userEvent.click(await findPassesButton());
      await find(page.getByRole("dialog", { name: "All passes" }));
      worker.use(failingCloseApproaches());

      await jumpTo(ENDED);

      await expectUnavailable();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      await expect.element(tryAgain()).toHaveFocus();

      worker.use(
        closeApproaches({
          ...savedWeek,
          start: "2027-01-02",
          end: "2027-01-08",
          checkedAt: "2027-01-02T00:00:00.000Z",
        })
      );
      await userEvent.click(tryAgain());
      await findPassesButton();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

      await userEvent.click(page.getByRole("button", { name: "About" }));
      await expect
        .element(page.getByRole("dialog", { name: "About" }))
        .toBeVisible();
    });
  });

  describe("while the page stays open", () => {
    let requests: number;
    const count = ({ request }: { request: Request }) => {
      if (request.url.endsWith("/api/close-approaches")) requests += 1;
    };

    beforeEach(() => {
      requests = 0;
      worker.events.on("request:start", count);
      useFakeClock();
    });
    afterEach(() => worker.events.removeListener("request:start", count));

    /** Until the next refresh, and until it has been answered */
    const refresh = async () => {
      const before = requests;
      await passTime(30 * MINUTE);
      await expect.poll(() => requests).toBe(before + 1);
      await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    };

    it("never announces the age", async () => {
      await renderApp();
      await findCard();
      const announced = recordAnnouncements();

      await passTime(5 * MINUTE);

      const status = header().getByText("Updated 45m ago");
      expect(liveRegion(status.element())).toBeNull();
      expect(announced).toEqual([]);
    });

    it("announces the notice once, however long the outage", async () => {
      await renderApp("/", Date.parse("2026-12-26T23:50:00Z"));
      await findCard();
      await expect.element(notice()).not.toBeInTheDocument();
      const announced = recordAnnouncements();

      await passTime(10 * MINUTE);
      await expect.element(page.getByText(NOTICE)).toBeVisible();
      await refresh();
      worker.use(failingCloseApproaches());
      await refresh();
      await refresh();

      await expect.element(notice()).toBeVisible();
      expect(announced).toEqual([NOTICE]);
    });

    it.each([
      { failure: "the API fails", handler: failingCloseApproaches(), now: NOW },
      {
        failure: "the week has ended",
        handler: closeApproaches(savedWeek),
        now: ENDED,
      },
    ])("announces once that $failure", async ({ handler, now }) => {
      worker.use(handler);
      await renderApp("/", now);
      await expectUnavailable();
      const announced = recordAnnouncements();

      await refresh();
      await refresh();

      await expectUnavailable();
      expect(announced).toEqual([]);
    });

    it("keeps the data and ages it when refreshes fail", async () => {
      await renderApp();
      await findCard();
      worker.use(failingCloseApproaches());

      await refresh();

      await expect.element(await findCard()).toBeVisible();
      await expect.element(header()).toHaveTextContent("Updated 1h ago");
      await expect.element(page.getByText(UNAVAILABLE)).not.toBeInTheDocument();
      await expect
        .element(page.getByRole("button", { name: "Try again" }))
        .not.toBeInTheDocument();
    });

    it("keeps the data and ages it when the browser goes offline", async () => {
      await renderApp();
      await findCard();
      await act(() => onlineManager.setOnline(false));

      await passTime(4 * 60 * MINUTE);

      expect(requests).toBe(1);
      await expect.element(await findCard()).toBeVisible();
      await expect
        .element(header())
        .toHaveTextContent("Delayed · updated 4h ago");
      await expect.element(page.getByText(UNAVAILABLE)).not.toBeInTheDocument();
      await expect
        .element(page.getByRole("button", { name: "Try again" }))
        .not.toBeInTheDocument();
    });

    it.each([
      { state: "the notice", now: NEXT_DAY, text: NOTICE },
      { state: "the failure", now: ENDED, text: UNAVAILABLE },
    ])(
      "keeps $state, unannounced, for a visitor who returns during an outage",
      async ({ now, text }) => {
        await renderApp("/", now);
        await find(page.getByText(text));
        const announced = recordAnnouncements();
        const visibility = vi
          .spyOn(document, "visibilityState", "get")
          .mockReturnValue("hidden");
        await passTime(3 * 60 * MINUTE);
        const { handler, respond } = pendingCloseApproaches(savedWeek);
        worker.use(handler);

        visibility.mockReturnValue("visible");
        await act(() =>
          document.dispatchEvent(
            new Event("visibilitychange", { bubbles: true })
          )
        );
        await expect.poll(() => requests).toBe(2);
        await expect.element(page.getByText(text)).toBeVisible();
        respond();
        await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

        await expect.element(page.getByText(text)).toBeVisible();
        expect(announced).toEqual([]);
      }
    );
  });
});
