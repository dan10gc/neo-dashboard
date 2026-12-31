import type { Meta, StoryObj } from "@storybook/react-vite";

import { SectionError } from "./section-error";

const meta = {
  component: SectionError,
  tags: ["autodocs"],
} satisfies Meta<typeof SectionError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithMessage: Story = {
  args: { message: "The 3D view couldn't load" },
};
