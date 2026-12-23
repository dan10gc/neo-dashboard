import type { Meta, StoryObj } from "@storybook/react-vite";

import { getCloseApproaches } from "@/lib/transformers/transformers";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";

import { CloseApproaches } from "./close-approaches";

const HOUR_MS = 60 * 60 * 1000;

const week = getCloseApproaches(mockNeoWeekResponse);
// Moves the fixture week, so that a few of its passes have just happened
const offset = Date.now() - week[4].time - HOUR_MS;
const approaches = week.map((pass) => ({ ...pass, time: pass.time + offset }));

const meta = {
  title: "Features/Dashboard/CloseApproaches",
  component: CloseApproaches,
} satisfies Meta<typeof CloseApproaches>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Week: Story = { args: { approaches } };

export const WithoutPhas: Story = {
  args: {
    approaches: approaches.map((pass) => ({
      ...pass,
      isPha: false,
      isClosestPha: false,
    })),
  },
};

export const Empty: Story = { args: { approaches: [] } };
