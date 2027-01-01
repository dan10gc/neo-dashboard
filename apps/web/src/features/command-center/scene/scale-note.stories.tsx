import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen } from "storybook/test";

import { ScaleNote } from "./scale-note";

const meta = {
  component: ScaleNote,
  tags: ["autodocs"],
} satisfies Meta<typeof ScaleNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Nothing bends here, so there is nothing to explain */
export const TrueScale: Story = { args: { isTrueScale: true } };

export const Explained: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Distances compressed/ })
    );
    // In a portal, outside the story's own element
    await expect(
      await screen.findByRole("dialog", { name: "About the distances" })
    ).toHaveTextContent("Space near Earth is stretched");
  },
};
