import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { AsteroidNotInWeek } from "./asteroid-not-in-week";

const meta = {
  component: AsteroidNotInWeek,
  tags: ["autodocs"],
  args: { designation: "2025 AB3", onSeePasses: fn() },
  decorators: [
    (Story) => (
      <div className="max-w-110 bg-card px-6 pb-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AsteroidNotInWeek>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThisWeek: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "See this week's passes" })
    );
    await expect(args.onSeePasses).toHaveBeenCalledOnce();
  },
};

export const EarlierWeek: Story = { args: { earlierDates: "Dec 26 – Jan 1" } };
