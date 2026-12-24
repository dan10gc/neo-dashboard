import type { Meta, StoryObj } from "@storybook/react-vite";

import { getCloseApproaches } from "@/lib/transformers/transformers";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";

import { SizeVelocityScatter } from "./size-velocity-scatter";

const week = getCloseApproaches(mockNeoWeekResponse);

const meta = {
  title: "Features/Dashboard/SizeVelocityScatter",
  component: SizeVelocityScatter,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof SizeVelocityScatter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 40 objects, 3 of them PHAs. The closest PHA is named on desktop */
export const RealWeek: Story = {
  args: { approaches: week },
};

export const NoPhas: Story = {
  args: { approaches: week.filter(({ isPha }) => !isPha) },
};

/** The size axis extends below 10 m, and no point is cut off */
export const TinyAndHugeObjects: Story = {
  args: {
    approaches: [
      { ...week[0], diameter: 0.4, kmPerSecond: 1 },
      { ...week[1], diameter: 99_000, kmPerSecond: 45.8 },
    ],
  },
};

export const NoObjects: Story = {
  args: { approaches: [] },
};
