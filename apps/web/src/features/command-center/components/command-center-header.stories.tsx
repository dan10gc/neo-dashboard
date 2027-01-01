import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { CommandCenterHeader } from "./command-center-header";

const meta = {
  component: CommandCenterHeader,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    trackedCount: 34,
    dataAge: "Updated 40m ago",
    openPanel: null,
    onTogglePanel: fn(),
    passesButtonRef: { current: null },
    aboutButtonRef: { current: null },
  },
} satisfies Meta<typeof CommandCenterHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Updated: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /All passes/ }));
    await expect(args.onTogglePanel).toHaveBeenLastCalledWith("passes");
    await userEvent.click(canvas.getByRole("button", { name: "About" }));
    await expect(args.onTogglePanel).toHaveBeenLastCalledWith("about");
  },
};

export const Delayed: Story = { args: { dataAge: "Delayed · updated 4h ago" } };

/** While loading, and when there is no data */
export const WithoutData: Story = {
  args: { trackedCount: undefined, dataAge: undefined },
};

/** Less tall on a phone held sideways, with two lines that still fit */
export const Sideways: Story = {
  globals: { viewport: { value: "sideways" } },
  parameters: { docs: { story: { inline: false, height: "390px" } } },
  play: async ({ canvas }) => {
    const header = canvas.getByRole("banner");
    await expect(header.offsetHeight).toBe(44);
    await expect(header.scrollHeight).toBeLessThanOrEqual(44);
  },
};
