import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";

import { describeScene } from "@/lib/transformers";
import { savedWeek } from "@/test/fixtures/saved-week";

import { WhichOne } from "./which-one";

const { asteroids } = describeScene(savedWeek);

const meta = {
  component: WhichOne,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: { story: { inline: false, height: "400px" } },
  },
  args: {
    isOpen: true,
    asteroids: asteroids.slice(0, 3),
    point: { x: 180, y: 40 },
    onPick: fn(),
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <main className="relative h-dvh bg-background">
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof WhichOne>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const [first, second] = args.asteroids;
    const name = `${second.name} ${second.missDistance}`;
    await expect(
      await screen.findByRole("dialog", { name: "Which one?" })
    ).toBeVisible();
    await expect(
      screen.getByRole("button", { name: `${first.name} ${first.missDistance}` })
    ).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name }));
    await expect(args.onPick).toHaveBeenCalledWith(second.designation);
  },
};

/** In a crowded place the list scrolls */
export const Many: Story = {
  args: { asteroids: asteroids.slice(0, 20) },
};
