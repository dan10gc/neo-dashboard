import type { Meta, StoryObj } from "@storybook/react-vite";

import { assessCloseApproaches } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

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
  assessment: assessCloseApproaches({
    passes: savedWeek.passes.map((pass) =>
      pass.designation === "5693"
        ? { ...pass, missDistanceAu: { best: au, min: au, max: au } }
        : pass
    ),
  }),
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

export const Open: Story = {
  ...Tracked,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector("button")!.click();
  },
};
