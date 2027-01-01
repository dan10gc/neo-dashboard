import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";

import { ViewControls } from "./view-controls";

const meta = {
  component: ViewControls,
  tags: ["autodocs"],
  args: {
    isWide: true,
    isRotating: true,
    onRotatingChange: fn(),
    onMove: fn(),
  },
} satisfies Meta<typeof ViewControls>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every button in a column, beside the scene */
export const Desktop: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Turn left" }));
    await expect(args.onMove).toHaveBeenCalledWith("turn-left");
    await userEvent.click(
      canvas.getByRole("button", { name: "Pause rotation" })
    );
    await expect(args.onRotatingChange).toHaveBeenCalledWith(false);
  },
};

export const Paused: Story = {
  args: { isRotating: false },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Start rotation" })
    );
    await expect(args.onRotatingChange).toHaveBeenCalledWith(true);
  },
};

/** Only the pause button and "View" are always there */
export const Phone: Story = { args: { isWide: false } };

/** It stays open, to press more than once */
export const PhoneOpen: Story = {
  args: { isWide: false },
  decorators: [
    (Story) => (
      <div className="flex justify-end pt-32">
        <Story />
      </div>
    ),
  ],
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "View" }));
    // In a portal, outside the canvas
    const zoomIn = await screen.findByRole("button", { name: "Zoom in" });
    await userEvent.click(zoomIn);
    await userEvent.click(zoomIn);
    await expect(args.onMove).toHaveBeenCalledTimes(2);
    await expect(zoomIn).toBeVisible();
  },
};
