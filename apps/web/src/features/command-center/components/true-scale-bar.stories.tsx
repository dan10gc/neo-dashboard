import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { CommandCenterFooter } from "./command-center-footer";
import { TrueScaleBar } from "./true-scale-bar";

const meta = {
  component: TrueScaleBar,
  tags: ["autodocs"],
  args: { name: "2026 YP", onOpenDetails: fn(), onClose: fn() },
  decorators: [
    (Story, { parameters }) => (
      <div
        className={parameters.isWholeWidth ? undefined : "w-[390px] max-w-full"}
      >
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

/** On a phone held sideways it shares the footer's line */
export const BesideTheFooter: Story = {
  args: { name: "153814 (2001 WN5)" },
  globals: { viewport: { value: "sideways" } },
  parameters: {
    isWholeWidth: true,
    layout: "fullscreen",
    docs: { story: { inline: false, height: "390px" } },
  },
  render: (args) => (
    <div className="relative flex h-dvh flex-col justify-end">
      <TrueScaleBar {...args} />
      <CommandCenterFooter />
    </div>
  ),
  play: async ({ args, canvas }) => {
    const bar = canvas.getByRole("group", { name: /at true scale$/ });
    const footer = canvas.getByRole("contentinfo");
    await expect(bar.getBoundingClientRect().top).toBe(
      footer.getBoundingClientRect().top
    );
    const name = canvas.getByText(args.name);
    await expect(name.scrollWidth).toBe(name.clientWidth);
  },
};
