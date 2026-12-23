import type { Meta, StoryObj } from "@storybook/react-vite";
import { BrowserRouter } from "react-router";

import { ALERT_LEVELS, type CloseApproachAssessment } from "@/lib/transformers";

import { AlertCard } from "./alert-card";

const meta = {
  title: "Features/Dashboard/Alert Card",
  component: AlertCard,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <BrowserRouter>
        <Story />
      </BrowserRouter>
    ),
  ],
} satisfies Meta<typeof AlertCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const closestObject = {
  name: "(2020 AZ1)",
  diameter: 28,
  lunarDistances: 0.4,
  time: Date.parse("2026-12-22T14:26:00Z"),
};

const weekAtLevel = (
  score: number,
  lunarDistances: number
): { assessment: CloseApproachAssessment } => ({
  assessment: {
    level: ALERT_LEVELS.find((level) => level.score === score)!,
    totalTracked: 40,
    totalPhas: 3,
    closestPha: {
      name: "(2019 YZ3)",
      diameter: 334,
      lunarDistances,
      time: Date.parse("2026-12-25T19:16:00Z"),
    },
    closestObject,
    fastestKmPerSecond: 28.2,
  },
});

export const Level5InsideTheMoonsOrbit: Story = { args: weekAtLevel(5, 0.8) };
export const Level4VeryClose: Story = { args: weekAtLevel(4, 2.5) };
export const Level3Close: Story = { args: weekAtLevel(3, 7.7) };
export const Level2Tracked: Story = { args: weekAtLevel(2, 22.8) };
export const Level1Routine: Story = { args: weekAtLevel(1, 77.1) };

export const NoPhas: Story = {
  args: {
    assessment: {
      ...weekAtLevel(1, 0).assessment,
      totalPhas: 0,
      closestPha: undefined,
    },
  },
};

export const NoObjects: Story = {
  args: {
    assessment: {
      ...weekAtLevel(1, 0).assessment,
      totalTracked: 0,
      totalPhas: 0,
      closestPha: undefined,
      closestObject: undefined,
      fastestKmPerSecond: undefined,
    },
  },
};
