import type { Meta, StoryObj } from "@storybook/react-vite";

import { DataNotice } from "./data-notice";

const meta = {
  component: DataNotice,
  tags: ["autodocs"],
  args: { dates: "Dec 26 – Jan 1" },
} satisfies Meta<typeof DataNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EarlierWeek: Story = {};

/** As wide as on a phone, where it wraps */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-[390px]">
        <Story />
      </div>
    ),
  ],
};
