import type { Meta, StoryObj } from "@storybook/react-vite";
import { screen, waitFor } from "storybook/test";

import { savedWeek } from "@/test/fixtures/saved-week";

import { CommandCenterPanel } from "./command-center-panel";

const meta = {
  title: "Features/Command Center/Panel",
  component: CommandCenterPanel,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    // Each opens over the page, so the docs need a frame for each
    docs: { story: { inline: false, height: "700px" } },
  },
  args: { onClose: () => {}, onReturnFocus: () => {}, week: savedWeek, dataAge: "Updated 40m ago" },
  decorators: [
    (Story) => (
      <main className="relative h-dvh overflow-clip bg-background">
        <Story />
      </main>
    ),
  ],
  // Checks the content, not the loading text or a half-open panel
  play: async () => {
    const panel = await screen.findByRole("dialog");
    await waitFor(() => {
      if (panel.textContent?.includes("Loading…")) throw new Error("Loading");
      if (panel.getAnimations().length) throw new Error("Moving");
    });
  },
} satisfies Meta<typeof CommandCenterPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllPassesDrawer: Story = {
  args: { panel: "passes", isWide: true },
};

export const AllPassesSheet: Story = {
  args: { panel: "passes", isWide: false },
};

export const AllPassesEmpty: Story = {
  args: { panel: "passes", isWide: true, week: { ...savedWeek, passes: [] } },
};

export const AllPassesOfAnEarlierWeek: Story = {
  args: { panel: "passes", isWide: true, earlierDates: "Dec 26 – Jan 1" },
};

export const AboutDrawer: Story = { args: { panel: "about", isWide: true } };

export const AboutSheet: Story = { args: { panel: "about", isWide: false } };

/** The week couldn't load, so there is no age */
export const AboutWithoutData: Story = {
  args: { panel: "about", isWide: true, week: undefined, dataAge: undefined },
};
