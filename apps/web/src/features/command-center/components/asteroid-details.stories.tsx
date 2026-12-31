import type { Pass } from "@neo-monitor/api-contract";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { UnitSystemContext } from "@/hooks/useUnitSystem";
import { savedWeek } from "@/test/fixtures/saved-week";

import { AsteroidDetails } from "./asteroid-details";

const savedPass = (designation: string) =>
  savedWeek.passes.find((pass) => pass.designation === designation)!;
/** The week's closest pass, with changes that the saved week doesn't have */
const closestWith = (changes: Partial<Pass>): Pass => ({
  ...savedPass("2026 YP"),
  ...changes,
});

const meta = {
  component: AsteroidDetails,
  tags: ["autodocs"],
  args: { week: savedWeek },
  decorators: [
    (Story) => (
      <div className="max-w-110 bg-card px-6 pb-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AsteroidDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EstimatedSize: Story = { args: { pass: savedPass("2026 YE1") } };

export const MeasuredSize: Story = { args: { pass: savedPass("393569") } };

export const UnknownSizeAndBrightness: Story = {
  args: { pass: closestWith({ size: null, h: null, brightestMagnitude: null }) },
};

export const ClosestThisWeek: Story = {
  args: {
    pass: savedPass("2026 YP"),
  },
};

export const PotentiallyHazardous: Story = { args: { pass: savedPass("5693") } };

export const UncertainPath: Story = { args: { pass: savedPass("2020 AM") } };

/** JPL gives neither the time's nor the path's uncertainty */
export const UncertainPathWithoutValue: Story = {
  args: {
    pass: closestWith({
      closestAtSigma: null,
      path: {
        ...savedPass("2026 YP").path!,
        maxUncertaintyKm: null,
        isUncertain: true,
      },
    }),
  },
};

export const NoPath: Story = {
  args: { pass: closestWith({ path: null, brightestMagnitude: null }) },
};

export const ImperialUnits: Story = {
  args: { pass: savedPass("5693") },
  decorators: [
    (Story) => (
      <UnitSystemContext
        value={{ unitSystem: "imperial", setUnitSystem: () => {} }}
      >
        <Story />
      </UnitSystemContext>
    ),
  ],
};
