import type { Meta, StoryObj } from "@storybook/react-vite";

import { describePath } from "@/lib/transformers";
import { savedPass, savedWeek } from "@/test/fixtures/saved-week";

import { WeekCurve } from "./week-curve";

const curveOf = (designation: string) => {
  const pass = savedPass(designation);
  const { curve, days, uncertainty } = describePath(savedWeek, pass)!;
  return { curve, days, isPha: pass.isPha, isUncertain: uncertainty !== null };
};

const meta = {
  component: WeekCurve,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="max-w-98 bg-card py-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WeekCurve>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Close enough to compare with the Moon */
export const NearTheMoon: Story = { args: curveOf("2026 YP") };

export const Approaching: Story = { args: curveOf("2026 XO9") };

export const PotentiallyHazardous: Story = { args: curveOf("5693") };

export const UncertainPath: Story = { args: curveOf("2021 PF7") };

/** The line stays high and nearly flat, and the Moon is at the bottom */
export const FarAway: Story = { args: curveOf("2009 DT10") };

export const InsideTheMoonsDistance: Story = {
  args: {
    ...curveOf("2026 YP"),
    curve: curveOf("2026 YP").curve.map((point) => ({
      ...point,
      lunarDistances: point.lunarDistances - 1.2,
    })),
  },
};
