import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { SceneMessage } from "./scene-message";

const meta = {
  component: SceneMessage,
  tags: ["autodocs"],
  args: { isLoading: false, isUnavailable: false, onTryAgain: fn() },
} satisfies Meta<typeof SceneMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = { args: { isLoading: true } };

export const Unavailable: Story = {
  args: { isUnavailable: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onTryAgain).toHaveBeenCalledOnce();
  },
};

/** After "Try again", which does nothing more until the request has ended */
export const TryingAgain: Story = {
  args: { isLoading: true, isUnavailable: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onTryAgain).not.toHaveBeenCalled();
  },
};
