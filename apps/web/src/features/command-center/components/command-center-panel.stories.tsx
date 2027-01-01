import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { savedWeek } from "@/test/fixtures/saved-week";

import { createTimeline } from "../timeline/create-timeline";
import { getTrackingWindow } from "../timeline/tracking-window";

import { CommandCenterPanel } from "./command-center-panel";

const PASSES = { name: "passes", step: "list" } as const;
const ABOUT = { name: "about", step: "about" } as const;
const asteroid = (param: string) =>
  ({ name: "asteroid", param, step: param }) as const;

const timeline = createTimeline();
timeline.update(
  getTrackingWindow(savedWeek),
  Date.parse("2026-12-26T17:40:00Z")
);

/** Checks the content, not the loading text or a half-open panel */
const waitUntilReady = async () => {
  const panel = await screen.findByRole("dialog");
  await waitFor(() => {
    if (panel.textContent?.includes("Loading…")) throw new Error("Loading");
    if (panel.getAnimations().length) throw new Error("Moving");
  });
};

const meta = {
  title: "Features/Command Center/Panel",
  component: CommandCenterPanel,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    // Each opens over the page, so the docs need a frame for each
    docs: { story: { inline: false, height: "700px" } },
  },
  args: {
    onClose: () => {},
    onOpenAsteroid: () => {},
    onGoToClosest: () => {},
    onOpenTrueScale: () => {},
    onCloseTrueScale: () => {},
    onMinimizedChange: () => {},
    timeline,
    onReplaceWithPasses: () => {},
    onReturnFocus: () => {},
    week: savedWeek,
    dataAge: "Updated 40m ago",
  },
  decorators: [
    (Story) => (
      <main className="relative h-dvh overflow-clip bg-background">
        <Story />
      </main>
    ),
  ],
  play: waitUntilReady,
} satisfies Meta<typeof CommandCenterPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllPassesDrawer: Story = {
  args: { panel: PASSES, isWide: true },
};

export const AllPassesSheet: Story = {
  args: { panel: PASSES, isWide: false },
};

export const AllPassesEmpty: Story = {
  args: { panel: PASSES, isWide: true, week: { ...savedWeek, passes: [] } },
};

export const AllPassesOfAnEarlierWeek: Story = {
  args: { panel: PASSES, isWide: true, earlierDates: "Dec 26 – Jan 1" },
};

export const AboutDrawer: Story = { args: { panel: ABOUT, isWide: true } };

export const AboutSheet: Story = { args: { panel: ABOUT, isWide: false } };

/** The week couldn't load, so there is no age */
export const AboutWithoutData: Story = {
  args: { panel: ABOUT, isWide: true, week: undefined, dataAge: undefined },
};

export const AsteroidDrawer: Story = {
  args: { panel: asteroid("2026 YP"), isWide: true },
};

/** Half height, with the page behind it in view */
export const AsteroidSheet: Story = {
  args: { panel: asteroid("2026 YP"), isWide: false },
};

/** Full height dims the page */
export const AsteroidSheetExpanded: Story = {
  args: { panel: asteroid("2026 YP"), isWide: false },
  play: async ({ userEvent }) => {
    await waitUntilReady();
    await userEvent.click(screen.getByRole("button", { name: "Expand" }));
    const panel = screen.getByRole("dialog");
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeCloseTo(
        window.innerHeight - 24,
        0
      )
    );
  },
};

/** On a phone held sideways it opens at full height */
export const AsteroidSheetSideways: Story = {
  args: { panel: asteroid("2026 YP"), isWide: false },
  globals: { viewport: { value: "sideways" } },
  play: async () => {
    await waitUntilReady();
    await expect(screen.getByRole("button", { name: "Shrink" })).toBeVisible();
  },
};

/** "Go to closest approach" shrinks a full-height sheet, so the scene is in view */
export const AsteroidSheetAfterGoToClosest: Story = {
  args: { panel: asteroid("2026 YP"), isWide: false, onGoToClosest: fn() },
  play: async ({ args, userEvent }) => {
    await waitUntilReady();
    await userEvent.click(screen.getByRole("button", { name: "Expand" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Go to closest approach" })
    );
    await expect(args.onGoToClosest).toHaveBeenCalledOnce();
    const panel = screen.getByRole("dialog");
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeCloseTo(
        window.innerHeight / 2,
        0
      )
    );
  },
};

/** At true scale, the sheet can shrink to a bar */
export const TrueScaleSheet: Story = {
  args: {
    panel: asteroid("2026 YP"),
    isWide: false,
    isTrueScale: true,
    onMinimizedChange: fn(),
  },
  play: async ({ args, userEvent }) => {
    await waitUntilReady();
    await userEvent.click(screen.getByRole("button", { name: "Minimize" }));
    await expect(args.onMinimizedChange).toHaveBeenCalledWith(true);
  },
};

/** From a link to an asteroid that the week doesn't have */
export const AsteroidNotInWeekDrawer: Story = {
  args: { panel: asteroid("2025-AB3"), isWide: true },
};

export const AsteroidNotInWeekSheet: Story = {
  args: { panel: asteroid("2025-AB3"), isWide: false },
};

/** The first pass of the week has none before it */
export const AsteroidFirstOfTheWeek: Story = {
  args: {
    panel: asteroid("2026 YR1"),
    isWide: true,
    onOpenAsteroid: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    await waitUntilReady();
    const previous = canvas.getByRole("button", { name: "Previous asteroid" });
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(previous);
    await expect(args.onOpenAsteroid).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Next asteroid" }));
    await expect(args.onOpenAsteroid).toHaveBeenCalledWith("2026 YE1");
  },
};
