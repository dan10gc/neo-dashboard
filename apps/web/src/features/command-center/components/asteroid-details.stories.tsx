import type { Pass } from "@neo-monitor/api-contract";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { UnitSystemContext } from "@/hooks/useUnitSystem";
import { savedPass, savedWeek } from "@/test/fixtures/saved-week";

import { createTimeline } from "../timeline/create-timeline";
import { getTrackingWindow } from "../timeline/tracking-window";

import { AsteroidDetails } from "./asteroid-details";

/** A timeline at a time of the saved week */
const timelineAt = (time: string) => {
  const timeline = createTimeline();
  timeline.update(getTrackingWindow(savedWeek), Date.parse(time));
  return timeline;
};

/** The week's closest pass, with changes that the saved week doesn't have */
const closestWith = (changes: Partial<Pass>): Pass => ({
  ...savedPass("2026 YP"),
  ...changes,
});

const meta = {
  component: AsteroidDetails,
  tags: ["autodocs"],
  args: {
    week: savedWeek,
    timeline: timelineAt("2026-12-26T17:40:00Z"),
    onGoToClosest: fn(),
    isTrueScale: false,
    onOpenTrueScale: fn(),
    onCloseTrueScale: fn(),
  },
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
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Go to closest approach" })
    );
    await expect(args.onGoToClosest).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole("button", { name: "See true scale" }));
    await expect(args.onOpenTrueScale).toHaveBeenCalledOnce();
  },
};

/** The same button goes back */
export const TrueScale: Story = {
  args: { pass: savedPass("2026 YP"), isTrueScale: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Back to compressed view" })
    );
    await expect(args.onCloseTrueScale).toHaveBeenCalledOnce();
  },
};

/** The distance at the time shown is then the miss distance */
export const AtClosestApproach: Story = {
  args: {
    pass: savedPass("2026 YP"),
    timeline: timelineAt(savedPass("2026 YP").closestAt),
  },
};

/** The last moment of the week is 24:00, as on the timeline */
export const AtTheEndOfTheWeek: Story = {
  args: {
    pass: savedPass("2026 YP"),
    timeline: timelineAt("2027-01-02T00:00:00Z"),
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

/** Without a path there is no distance at the time shown, and no button to go there */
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
