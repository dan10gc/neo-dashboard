import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { describeScene } from "@/lib/transformers";
import { savedWeek, weekWithoutPaths } from "@/test/fixtures/saved-week";

import { SceneArea } from "./scene-area";

const content = describeScene(savedWeek);

const meta = {
  component: SceneArea,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    content,
    shownTime: {
      getTime: () => Date.parse("2026-12-26T17:40:00Z"),
      subscribe: () => () => {},
    },
    selected: null,
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <div className="relative h-[700px] max-w-full overflow-clip bg-background">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SceneArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", { name: /^34 asteroids passing Earth/ })
    ).toBeVisible();
  },
};

/** A white circle, a brighter path and a label. The scene has turned to it */
export const Selected: Story = { args: { selected: "2026 XO9" } };

/** The closest asteroid keeps its brackets */
export const ClosestSelected: Story = { args: { selected: "2026 YP" } };

/** It looks as strong as the others while it's selected, and has its path */
export const FarOutSelected: Story = { args: { selected: "2001 YO2" } };

/** Its path stays fainter than one that JPL knows well */
export const UncertainSelected: Story = { args: { selected: "2021 PF7" } };

const atTrueScale: Story["play"] = async ({ canvas }) => {
  await expect(
    await canvas.findByRole("img", { name: /^The path of .* at true scale/ })
  ).toBeVisible();
};

/** A near pass, with the Moon's orbit around Earth */
export const TrueScaleNear: Story = {
  args: { selected: "2026 YP", isTrueScale: true },
  play: atTrueScale,
};

/** From this far, the Moon is right beside Earth */
export const TrueScaleFar: Story = {
  args: { selected: "2026 VX3", isTrueScale: true },
  play: atTrueScale,
};

/** Fainter here too, with the reason */
export const TrueScaleUncertain: Story = {
  args: { selected: "2021 PF7", isTrueScale: true },
  play: async (context) => {
    await atTrueScale(context);
    await expect(
      context.canvas.getByText(/^Uncertain path\. JPL's best estimate/)
    ).toBeVisible();
  },
};

/** Earth is in the middle of the space beside the details */
export const BesideDrawer: Story = {
  args: { selected: "2026 XO9", covered: { right: 440, bottom: 0 } },
};

/** An earlier week, during an outage, isn't "this week" */
export const EarlierWeek: Story = {
  args: { content: describeScene(savedWeek, "Dec 26 – Jan 1") },
};

/** Narrow scenes have one ring label */
export const Phone: Story = {
  decorators: [
    (Story) => (
      <div className="relative h-[640px] w-[390px] max-w-full">
        <Story />
      </div>
    ),
  ],
};

/** On a phone held sideways it goes between the scale note and the buttons */
export const Sideways: Story = {
  globals: { viewport: { value: "sideways" } },
  parameters: { docs: { story: { inline: false, height: "390px" } } },
  decorators: [
    (Story) => (
      <div className="relative h-[187px]">
        <Story />
      </div>
    ),
  ],
  play: Default.play,
};

/** The closest asteroid of the week has no path */
export const ClosestNotDrawn: Story = {
  args: {
    content: describeScene(weekWithoutPaths("2026 YP")),
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Closest this week, 2026 YP, can't be drawn.")
    ).toBeVisible();
  },
};

/** After a crash, here from a path without points */
export const Failed: Story = {
  args: {
    content: {
      ...content,
      asteroids: [{ ...content.asteroids[0], points: [] }],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("The 3D view couldn't load")
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Reload" })).toBeVisible();
  },
};
