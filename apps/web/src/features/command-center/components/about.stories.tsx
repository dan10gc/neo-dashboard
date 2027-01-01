import type { Meta, StoryObj } from "@storybook/react-vite";

import { About } from "./about";

const meta = {
  component: About,
  tags: ["autodocs"],
  args: { dataAge: "Updated 40m ago" },
} satisfies Meta<typeof About>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With reduced motion on your device, it also says why the view doesn't turn */
export const Default: Story = {};

/** Without a week to show */
export const WithoutData: Story = { args: { dataAge: undefined } };
