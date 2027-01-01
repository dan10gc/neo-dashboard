import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DESKTOP, MOBILE, NOW, renderApp } from "@/test/app";
import {
  resetBrowserSettingsAfterEach,
  setLanguage,
} from "@/test/browser-settings";
import { findLowContrastText } from "@/test/contrast";
import { savedWeek } from "@/test/fixtures/saved-week";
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

const header = () => screen.getByRole("banner");
const findCard = () =>
  screen.findByRole("region", { name: "Close approach alert" });
const findBar = () => screen.findByRole("button", { name: /^Alert level/ });
const findPassesButton = () =>
  screen.findByRole("button", { name: "All passes · 34" });
const queryPassesButton = () =>
  screen.queryByRole("button", { name: /All passes/ });
const tryAgain = () => screen.getByRole("button", { name: "Try again" });
const queryNotice = () => screen.queryByText(/^Showing/);
const box = (element: Element) => element.getBoundingClientRect();

const expectUnavailable = async () => {
  expect(await screen.findByText(UNAVAILABLE)).toBeVisible();
  expect(tryAgain()).toBeVisible();
  expect(header()).toHaveTextContent("NEO Monitor");
  expect(header()).not.toHaveTextContent(/\d|updated/i);
  expect(screen.getByRole("main")).not.toHaveTextContent(/\d/);
  expect(queryPassesButton()).toBeNull();
  expect(queryNotice()).toBeNull();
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
  const jumpTo = (now: number) => {
    vi.setSystemTime(now);
    passTime(SECOND);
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
    ])("says $label in the header, without a notice", async ({ now, label }) => {
      renderApp("/", now);
      await findPassesButton();

      const status = within(header()).getByText(label);
      expect(status).toBeVisible();
      expect(box(status).right).toBeLessThanOrEqual(
        box(await findPassesButton()).left
      );
      expect(status.scrollWidth).toBeLessThanOrEqual(status.clientWidth);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
      expect(queryNotice()).toBeNull();
    });

    it("shows a notice under the header when an earlier week is shown", async () => {
      renderApp("/", NEXT_DAY);

      const notice = await screen.findByText(NOTICE);
      expect(header()).toHaveTextContent("Delayed · updated 14h ago");
      expect(box(notice).top).toBeGreaterThanOrEqual(box(header()).bottom);
      expect(box(screen.getByRole("main")).top).toBeGreaterThanOrEqual(
        box(notice).bottom
      );
      expect(document.documentElement.scrollHeight).toBe(viewport[1]);
      expect(document.documentElement.scrollWidth).toBe(viewport[0]);
      expect(findLowContrastText()).toEqual([]);
    });
  });

  it("wraps the age on the narrowest phones when the font is wide", async () => {
    await page.viewport(320, 640);
    renderApp("/", NEXT_DAY);
    await findPassesButton();
    const status = within(header()).getByText("Delayed · updated 14h ago");

    status.style.letterSpacing = "2px";

    expect(document.documentElement.scrollWidth).toBe(320);
    expect(box(header()).height).toBe(56);
    expect(box(status).bottom).toBeLessThanOrEqual(box(header()).bottom);
    expect(
      box(screen.getByRole("heading", { level: 1 })).top
    ).toBeGreaterThanOrEqual(0);
  });

  it("announces the notice when the week arrives", async () => {
    const { handler, respond } = pendingCloseApproaches(savedWeek);
    worker.use(handler);
    renderApp("/", NEXT_DAY);
    const announced = recordAnnouncements();

    respond();

    await screen.findByText(NOTICE);
    await waitFor(() => expect(announced).toContain(NOTICE));
  });

  it("shows no notice in the short wait for a new week", async () => {
    worker.use(
      closeApproaches({ ...savedWeek, checkedAt: "2026-12-26T23:00:00.000Z" })
    );
    renderApp("/", Date.parse("2026-12-27T00:20:00Z"));

    expect(await findCard()).toHaveTextContent("this week");
    expect(header()).toHaveTextContent("Updated 1h ago");
    expect(queryNotice()).toBeNull();
  });

  describe("with an earlier week", () => {
    it("gives its dates in the card, the list and About's age", async () => {
      renderApp("/", NEXT_DAY);
      const card = await findCard();
      expect(card).toHaveTextContent(
        "Closest potentially hazardous pass during Dec 26 – Jan 1: 5693 (1993 EA)"
      );
      expect(card).not.toHaveTextContent("this week");

      await userEvent.click(await findPassesButton());
      const list = await screen.findByRole("dialog", { name: "All passes" });
      await within(list).findAllByRole("listitem");
      expect(within(list).getAllByText("Closest")).toHaveLength(1);
      expect(list).not.toHaveTextContent("this week");

      await userEvent.click(within(list).getByRole("button", { name: /^2026 YP / }));
      const details = await screen.findByRole("dialog", { name: /^Asteroid/ });
      expect(await within(details).findByText("Closest", { selector: "span" })).toBeVisible();
      expect(details).not.toHaveTextContent("this week");

      await userEvent.click(screen.getByRole("button", { name: "About" }));
      const about = await screen.findByRole("dialog", { name: "About" });
      expect(
        await within(about).findByText("Delayed · updated 14h ago")
      ).toBeVisible();
    });

    it("gives its dates in the bar and its sheet", async () => {
      await page.viewport(...MOBILE);
      worker.use(
        closeApproaches({
          ...savedWeek,
          passes: savedWeek.passes.map((pass) => ({ ...pass, isPha: false })),
        })
      );
      renderApp("/", NEXT_DAY);
      const bar = await findBar();
      expect(bar).toHaveTextContent("1 Routine · no PHAs during Dec 26 – Jan 1");

      await userEvent.click(bar);

      const sheet = await screen.findByRole("dialog", {
        name: "Alert level for Dec 26 – Jan 1",
      });
      expect(sheet).toHaveTextContent(
        "No potentially hazardous asteroids pass Earth during Dec 26 – Jan 1."
      );
      expect(sheet).not.toHaveTextContent("this week");
    });
  });

  describe("when there is no data to show", () => {
    it.each([
      { layout: "desktop", viewport: DESKTOP },
      { layout: "a phone", viewport: MOBILE },
    ])("says so when the saved week has ended, on $layout", async ({ viewport }) => {
      await page.viewport(...viewport);
      renderApp("/", ENDED);
      const announced = recordAnnouncements();

      await expectUnavailable();
      await waitFor(() => expect(announced).toEqual([UNAVAILABLE]));
      expect(findLowContrastText()).toEqual([]);
    });

    it("loads with Try again, which keeps the focus until then", async () => {
      worker.use(failingCloseApproaches());
      renderApp();
      await expectUnavailable();

      const { handler, respond } = pendingCloseApproaches(savedWeek);
      worker.use(handler);
      await userEvent.click(tryAgain());

      expect(await screen.findByText(/^Loading/)).toBeVisible();
      expect(tryAgain()).toHaveFocus();
      expect(screen.queryByTestId("alert-placeholder")).toBeNull();

      respond();

      expect(await findCard()).toBeVisible();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    });

    it("says so again when Try again fails", async () => {
      worker.use(failingCloseApproaches());
      renderApp();
      await expectUnavailable();
      const announced = recordAnnouncements();

      await userEvent.click(tryAgain());

      await waitFor(() => expect(announced.at(-1)).toBe(UNAVAILABLE));
      expect(announced).toHaveLength(2);
      expect(announced[0]).toMatch(/^Loading/);
    });

    it("closes an asteroid's details, and the list under them", async () => {
      useFakeClock();
      const { goBack } = renderApp("/close-approach-info");
      await screen.findByText("Understanding Close Approach Alerts");
      await userEvent.click(
        screen.getAllByRole("link", { name: "Back to this week" })[0]
      );
      await userEvent.click(await findPassesButton());
      await userEvent.click(await screen.findByRole("button", { name: /^2026 YP / }));
      await screen.findByRole("dialog", { name: "Asteroid 2026 YP" });
      worker.use(failingCloseApproaches());

      jumpTo(ENDED);

      await expectUnavailable();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await goBack();
      await screen.findByText("Understanding Close Approach Alerts");
    });

    it("closes the list for good, and leaves About usable", async () => {
      useFakeClock();
      renderApp();
      await userEvent.click(await findPassesButton());
      await screen.findByRole("dialog", { name: "All passes" });
      worker.use(failingCloseApproaches());

      jumpTo(ENDED);

      await expectUnavailable();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(tryAgain()).toHaveFocus());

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
      expect(screen.queryByRole("dialog")).toBeNull();

      await userEvent.click(screen.getByRole("button", { name: "About" }));
      expect(await screen.findByRole("dialog", { name: "About" })).toBeVisible();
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
      passTime(30 * MINUTE);
      await expect.poll(() => requests).toBe(before + 1);
      await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    };

    it("never announces the age", async () => {
      renderApp();
      await findCard();
      const announced = recordAnnouncements();

      passTime(5 * MINUTE);

      const status = within(header()).getByText("Updated 45m ago");
      expect(liveRegion(status)).toBeNull();
      expect(announced).toEqual([]);
    });

    it("announces the notice once, however long the outage", async () => {
      renderApp("/", Date.parse("2026-12-26T23:50:00Z"));
      await findCard();
      expect(queryNotice()).toBeNull();
      const announced = recordAnnouncements();

      passTime(10 * MINUTE);
      expect(await screen.findByText(NOTICE)).toBeVisible();
      await refresh();
      worker.use(failingCloseApproaches());
      await refresh();
      await refresh();

      expect(queryNotice()).toBeVisible();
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
      renderApp("/", now);
      await expectUnavailable();
      const announced = recordAnnouncements();

      await refresh();
      await refresh();

      await expectUnavailable();
      expect(announced).toEqual([]);
    });

    it("keeps the data and ages it when refreshes fail", async () => {
      renderApp();
      await findCard();
      worker.use(failingCloseApproaches());

      await refresh();

      expect(await findCard()).toBeVisible();
      expect(header()).toHaveTextContent("Updated 1h ago");
      expect(screen.queryByText(UNAVAILABLE)).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    });

    it("keeps the data and ages it when the browser goes offline", async () => {
      renderApp();
      await findCard();
      act(() => onlineManager.setOnline(false));

      passTime(4 * 60 * MINUTE);

      expect(requests).toBe(1);
      expect(await findCard()).toBeVisible();
      expect(header()).toHaveTextContent("Delayed · updated 4h ago");
      expect(screen.queryByText(UNAVAILABLE)).toBeNull();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    });

    it.each([
      { state: "the notice", now: NEXT_DAY, text: NOTICE },
      { state: "the failure", now: ENDED, text: UNAVAILABLE },
    ])(
      "keeps $state, unannounced, for a visitor who returns during an outage",
      async ({ now, text }) => {
        renderApp("/", now);
        await screen.findByText(text);
        const announced = recordAnnouncements();
        const visibility = vi
          .spyOn(document, "visibilityState", "get")
          .mockReturnValue("hidden");
        passTime(3 * 60 * MINUTE);
        const { handler, respond } = pendingCloseApproaches(savedWeek);
        worker.use(handler);

        visibility.mockReturnValue("visible");
        fireEvent(document, new Event("visibilitychange", { bubbles: true }));
        await expect.poll(() => requests).toBe(2);
        expect(screen.getByText(text)).toBeVisible();
        respond();
        await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

        expect(screen.getByText(text)).toBeVisible();
        expect(announced).toEqual([]);
      }
    );
  });
});
