import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { savedWeek } from "@/test/fixtures/saved-week";

import { createTimeline } from "./create-timeline";
import { Timeline, TimelinePlaceholder } from "./timeline";
import { HOUR_MS } from "./tracking-window";

const START = Date.parse("2026-12-26T00:00:00Z");
const END = START + 7 * 24 * HOUR_MS;
const NOW = Date.parse("2026-12-26T17:40:00Z");

/** A timeline at a time, or at Now */
const timelineAt = (time?: number) => {
  const timeline = createTimeline();
  timeline.update({ start: START, end: END }, NOW);
  if (time !== undefined) timeline.moveTo(time);
  return timeline;
};

const meta = {
  component: Timeline,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { timeline: timelineAt(), week: savedWeek, now: NOW, selected: null },
  // Its own timeline each time, so no story changes another's
  render: function Render(args) {
    const [timeline] = useState(() => {
      const { time, isNow } = args.timeline.getView();
      return timelineAt(isNow ? undefined : time);
    });
    return <Timeline {...args} timeline={timeline} />;
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** It follows the real clock, so there is nothing to go back to */
export const Now: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Back to now" })
    ).toHaveAttribute("aria-disabled", "true");
  },
};

/** At an hour that someone moved to */
export const Moved: Story = {
  args: { timeline: timelineAt(START + 82 * HOUR_MS) },
  play: async ({ canvas, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Time shown" });
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(slider).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("11:00 UTC")
    );
  },
};

/** Play has started, and the clock changes once per hour shown */
export const Playing: Story = {
  args: { timeline: timelineAt(START + 24 * HOUR_MS) },
  play: async ({ canvas, userEvent }) => {
    const slider = canvas.getByRole("slider", { name: "Time shown" });
    await userEvent.click(canvas.getByRole("button", { name: "Play" }));
    await waitFor(() =>
      expect(slider).toHaveAttribute(
        "aria-valuetext",
        expect.stringContaining("02:00 UTC")
      )
    );
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
    await expect(canvas.getByRole("button", { name: "Play" })).toBeVisible();
  },
};

/** The last moment of the week is 24:00, not the next day */
export const AtTheEnd: Story = {
  args: { timeline: timelineAt(END) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Replay" })).toBeVisible();
  },
};

/** The open asteroid's mark is a white circle, as in the scene */
export const Selected: Story = { args: { selected: "2026 XO9" } };

/** Keeps the space while the week loads */
export const Loading: Story = { render: () => <TimelinePlaceholder /> };
