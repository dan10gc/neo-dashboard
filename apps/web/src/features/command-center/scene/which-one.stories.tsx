import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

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
    const question = await screen.findByRole("dialog", { name: "Which one?" });
    // It fades in
    await waitFor(() => expect(question).toBeVisible());
    await expect(
      screen.getByRole("button", { name: new RegExp(`^${first.name} `) })
    ).toHaveFocus();

    await userEvent.click(
      screen.getByRole("button", { name: new RegExp(`^${second.name} `) })
    );
    await expect(args.onPick).toHaveBeenCalledWith(second.designation);
  },
};

/** In a crowded place the list scrolls */
export const Many: Story = {
  args: { asteroids: asteroids.slice(0, 20) },
};
