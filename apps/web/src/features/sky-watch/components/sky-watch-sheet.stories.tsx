import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";

import { Button } from "@/components/ui/button";

import { SkyWatchSheet } from "./sky-watch-sheet";
import { LOS_ANGELES, VISIBLE_ASTEROIDS } from "./story-data";

/** Opens and closes the sheet. As in the app, "Clear" also closes it. */
function SheetWithButton(props: ComponentProps<typeof SkyWatchSheet>) {
  const [open, setOpen] = useState(props.open);

  return (
    <div className="min-h-screen bg-background p-8">
      <Button onClick={() => setOpen(true)}>Open Sky Watch sheet</Button>
      <SkyWatchSheet
        {...props}
        open={open}
        onOpenChange={setOpen}
        onClearLocation={() => setOpen(false)}
      />
    </div>
  );
}

const meta = {
  title: "Features/Sky Watch/Sky Watch Sheet",
  component: SkyWatchSheet,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: (args) => <SheetWithButton {...args} />,
  args: {
    open: true,
    onOpenChange: () => {},
    onClearLocation: () => {},
    location: LOS_ANGELES,
    visibleAsteroids: VISIBLE_ASTEROIDS,
    moonPhase: "Waxing Crescent",
    moonCondition: "EXCELLENT",
  },
} satisfies Meta<typeof SkyWatchSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MultipleVisible: Story = {};

export const SingleVisible: Story = {
  args: { visibleAsteroids: VISIBLE_ASTEROIDS.slice(0, 1) },
};

export const NoVisible: Story = {
  args: {
    visibleAsteroids: [],
    moonPhase: "Full Moon",
    moonCondition: "VERY POOR",
  },
};

/** Enough objects to scroll */
export const ManyAsteroids: Story = {
  args: {
    visibleAsteroids: Array.from({ length: 12 }, (_, index) => ({
      ...VISIBLE_ASTEROIDS[index % VISIBLE_ASTEROIDS.length],
      id: `asteroid-${index}`,
      name: `(2024 AB${index + 1})`,
    })),
  },
};
