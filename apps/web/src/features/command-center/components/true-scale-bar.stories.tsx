import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { TrueScaleBar } from "./true-scale-bar";

const meta = {
  component: TrueScaleBar,
  tags: ["autodocs"],
  args: { name: "2026 YP", onOpenDetails: fn(), onClose: fn() },
  decorators: [
    (Story) => (
      <div className="w-[390px] max-w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TrueScaleBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Details" }));
    await expect(args.onOpenDetails).toHaveBeenCalledOnce();
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(
      canvas.getByRole("button", { name: "Compressed view" })
    );
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** Both buttons stay whole on the narrowest phones */
export const LongName: Story = {
  args: { name: "153814 (2001 WN5)" },
  decorators: [
    (Story) => (
      <div className="w-[320px] max-w-full">
        <Story />
      </div>
    ),
  ],
};
