import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  ALERT_LEVELS,
  type CloseApproachAssessment,
  type ClosePass,
} from "@/lib/transformers";

import { AlertCard } from "./alert-card";

const meta = {
  title: "Features/Command Center/Alert Card",
  component: AlertCard,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof AlertCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const closestObject = {
  name: "2026 YP",
  size: { kind: "estimated", minMeters: 3.5, maxMeters: 7.8 },
  lunarDistances: 0.4,
  time: Date.parse("2026-12-27T10:04:07Z"),
} as const;

const weekAtLevel = (
  score: number,
  lunarDistances: number
): { assessment: CloseApproachAssessment } => ({
  assessment: {
    level: ALERT_LEVELS.find((level) => level.score === score)!,
    totalTracked: 34,
    totalPhas: 2,
    closestPha: {
      name: "5693 (1993 EA)",
      size: { kind: "estimated", minMeters: 1171, maxMeters: 2618.4 },
      lunarDistances,
      time: Date.parse("2026-12-30T10:19:56Z"),
    },
    closestObject,
    fastestKmPerSecond: 41.5,
  },
});

export const Level5InsideTheMoonsOrbit: Story = { args: weekAtLevel(5, 0.8) };
export const Level4VeryClose: Story = { args: weekAtLevel(4, 2.5) };
export const Level3Close: Story = { args: weekAtLevel(3, 7.7) };
export const Level2Tracked: Story = { args: weekAtLevel(2, 22.8) };
export const Level1Routine: Story = { args: weekAtLevel(1, 77.1) };

const weekWithSize = (size: ClosePass["size"]) => {
  const { assessment } = weekAtLevel(2, 20.7);
  return {
    assessment: {
      ...assessment,
      closestPha: { ...assessment.closestPha!, size },
    },
  };
};

export const MeasuredSize: Story = {
  args: weekWithSize({ kind: "measured", meters: 551 }),
};
export const UnknownSize: Story = { args: weekWithSize(null) };

/** As wide as on the page on desktop */
export const Narrow: Story = {
  args: weekAtLevel(5, 0.8),
  decorators: [
    (Story) => (
      <div className="w-87">
        <Story />
      </div>
    ),
  ],
};

export const NoPhas: Story = {
  args: {
    assessment: {
      ...weekAtLevel(1, 0).assessment,
      totalPhas: 0,
      closestPha: undefined,
    },
  },
};

export const EarlierWeek: Story = {
  args: { ...weekAtLevel(2, 20.7), earlierDates: "Dec 26 – Jan 1" },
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
