import type { Meta, StoryObj } from "@storybook/react-vite";

import { ClosestBadge, KindBadge } from "./pass-badges";

const meta = {
  component: KindBadge,
  tags: ["autodocs"],
} satisfies Meta<typeof KindBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pha: Story = { args: { isPha: true } };

export const Other: Story = { args: { isPha: false } };

export const Closest: Story = {
  args: { isPha: false },
  render: () => <ClosestBadge isThisWeek />,
};

export const ClosestOfAnEarlierWeek: Story = {
  args: { isPha: false },
  render: () => <ClosestBadge isThisWeek={false} />,
};
