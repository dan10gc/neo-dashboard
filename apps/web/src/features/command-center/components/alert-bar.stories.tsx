import type { Meta, StoryObj } from "@storybook/react-vite";

import { assessCloseApproaches } from "@/lib/transformers";
import { savedWeek, weekWithClosestPha } from "@/test/fixtures/saved-week";

import { AlertBar } from "./alert-bar";

const meta = {
  title: "Features/Command Center/Alert Bar",
  component: AlertBar,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="max-w-[390px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AlertBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The saved week, with its closest PHA at another distance */
const weekWithClosestPhaAt = (au: number) => ({
  assessment: assessCloseApproaches(
    weekWithClosestPha({ missDistanceAu: { best: au, min: au, max: au } })
  ),
});

export const Tracked: Story = { args: weekWithClosestPhaAt(0.0531) };

/** The longest text, which can wrap */
export const InsideTheMoonsOrbit: Story = { args: weekWithClosestPhaAt(0.002) };

export const NoPhas: Story = {
  args: {
    assessment: assessCloseApproaches({
      passes: savedWeek.passes.filter((pass) => !pass.isPha),
    }),
  },
};

export const NoPhasInAnEarlierWeek: Story = {
  args: { ...NoPhas.args, earlierDates: "Dec 26 – Jan 1" },
};

export const Open: Story = {
  ...Tracked,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector("button")!.click();
  },
};
