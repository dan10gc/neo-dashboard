import type { Meta, StoryObj } from "@storybook/react-vite";

import { getAsteroidCountsByDate } from "@/lib/transformers/transformers";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";

import { ApproachBarChart } from "./approach-bar-chart";

const week = getAsteroidCountsByDate(mockNeoWeekResponse);

const meta = {
  title: "Features/Dashboard/ApproachBarChart",
  component: ApproachBarChart,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof ApproachBarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 40 objects over 7 days. 3 of the days have a PHA */
export const RealWeek: Story = {
  args: { data: week },
};

export const NoPhas: Story = {
  args: {
    data: week.map((day) => ({ ...day, phas: 0, others: day.total })),
  },
};

/** The axis still counts in whole numbers */
export const FewObjects: Story = {
  args: {
    data: week.map(({ date }) => ({ date, phas: 0, others: 1, total: 1 })),
  },
};

export const NoObjects: Story = {
  args: { data: [] },
};
