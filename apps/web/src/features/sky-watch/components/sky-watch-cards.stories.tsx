import type { Meta, StoryObj } from "@storybook/react-vite";

import type { VisibilitySummary } from "../hooks/useAsteroidVisibility";

import { SkyWatchCards } from "./sky-watch-cards";
import { LOS_ANGELES, VISIBLE_ASTEROIDS } from "./story-data";

const meta = {
  title: "Features/Sky Watch/Sky Watch Cards",
  component: SkyWatchCards,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  args: {
    location: null,
    locationState: "not-set",
    visibilitySummary: null,
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
} satisfies Meta<typeof SkyWatchCards>;

export default meta;
type Story = StoryObj<typeof meta>;

const withObjects: VisibilitySummary = {
  visibleCount: 3,
  peakViewingStart: "9:30 PM",
  peakViewingEnd: "11:00 PM",
  moonPhase: "Waning Gibbous",
  moonCondition: "MODERATE",
  telescopeCount: 2,
  binocularsCount: 1,
  nakedEyeCount: 0,
  bestAsteroid: VISIBLE_ASTEROIDS[0],
  visibleAsteroids: VISIBLE_ASTEROIDS,
};

const withoutObjects: VisibilitySummary = {
  visibleCount: 0,
  peakViewingStart: "",
  peakViewingEnd: "",
  moonPhase: "Full Moon",
  moonCondition: "VERY POOR",
  telescopeCount: 0,
  binocularsCount: 0,
  nakedEyeCount: 0,
  visibleAsteroids: [],
};

export const LocationNotSet: Story = {};

/** While the browser asks for permission or looks up the position */
export const LocationLoading: Story = {
  args: { locationState: "loading" },
};

export const LocationDenied: Story = {
  args: { locationState: "denied" },
};

/** The lookup failed or timed out, or the browser doesn't support it */
export const LocationFailed: Story = {
  args: { locationState: "error" },
};

export const ObjectsVisible: Story = {
  args: {
    location: LOS_ANGELES,
    locationState: "granted",
    visibilitySummary: withObjects,
  },
};

/** The brightest object is a potentially hazardous asteroid */
export const PhaAsPrimaryTarget: Story = {
  args: {
    location: LOS_ANGELES,
    locationState: "granted",
    visibilitySummary: { ...withObjects, bestAsteroid: VISIBLE_ASTEROIDS[1] },
  },
};

/** There is no data, or the calculation failed. The panel can still be opened */
export const VisibilityUnknown: Story = {
  args: { location: LOS_ANGELES, locationState: "granted" },
};

export const NoObjectsVisible: Story = {
  args: {
    location: LOS_ANGELES,
    locationState: "granted",
    visibilitySummary: withoutObjects,
  },
};

export const NoObjectsWithNextOpportunity: Story = {
  args: {
    location: LOS_ANGELES,
    locationState: "granted",
    visibilitySummary: {
      ...withoutObjects,
      nextOpportunity: {
        date: "Tue, Dec 22",
        asteroidName: "(2024 CD2)",
        time: "8:45 PM",
        equipment: "Telescope required",
      },
    },
  },
};
