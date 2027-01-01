import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn } from "storybook/test";

import { savedPass } from "@/test/fixtures/saved-week";

import { ShareButton } from "./share-button";

const meta = {
  component: ShareButton,
  tags: ["autodocs"],
  args: { pass: savedPass("2026 YP") },
  decorators: [
    (Story) => (
      <div className="flex flex-wrap items-center gap-3">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    // The same on every system: only some browsers have a share menu
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    return () => void Reflect.deleteProperty(navigator, "share");
  },
} satisfies Meta<typeof ShareButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LinkCopied: Story = {
  beforeEach: () => {
    spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Share" }));
    await expect(await canvas.findByText("Link copied")).toBeVisible();
  },
};

export const CopyFailed: Story = {
  beforeEach: () => {
    spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error());
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Share" }));
    await expect(
      await canvas.findByText("Couldn't copy the link")
    ).toBeVisible();
  },
};
