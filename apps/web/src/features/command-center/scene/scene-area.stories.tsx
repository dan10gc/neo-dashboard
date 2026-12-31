import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { SceneArea } from "./scene-area";

const content = describeScene(savedWeek);

const meta = {
  component: SceneArea,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  // 17:40 UTC on the first day
  args: { content, minute: 1060 },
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

/** The closest asteroid of the week has no path */
export const ClosestNotDrawn: Story = {
  args: {
    content: describeScene({
      ...savedWeek,
      passes: savedWeek.passes.map((pass) =>
        pass.designation === "2026 YP" ? { ...pass, path: null } : pass
      ),
    }),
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
      asteroids: [{ designation: "2026 YP", kind: "other", points: [] }],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("The 3D view couldn't load")
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Reload" })).toBeVisible();
  },
};
