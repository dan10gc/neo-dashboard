import type { Meta, StoryObj } from "@storybook/react-vite";

import { SkyWatchSkeleton } from "./sky-watch-skeleton";
import { LOS_ANGELES } from "./story-data";

const LOCATION_KEY = "neo-dashboard-observer-location";

const meta = {
  title: "Features/Sky Watch/Sky Watch Skeleton",
  component: SkyWatchSkeleton,
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    localStorage.removeItem(LOCATION_KEY);
  },
} satisfies Meta<typeof SkyWatchSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithoutLocation: Story = {};

export const WithSavedLocation: Story = {
  beforeEach: () => {
    localStorage.setItem(LOCATION_KEY, JSON.stringify(LOS_ANGELES));
    return () => localStorage.removeItem(LOCATION_KEY);
  },
};
