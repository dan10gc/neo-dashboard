import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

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

export const Updated: Story = {};

export const Delayed: Story = { args: { dataAge: "Delayed · updated 4h ago" } };

/** While loading, and when there is no data */
export const WithoutData: Story = {
  args: { trackedCount: undefined, dataAge: undefined },
};
