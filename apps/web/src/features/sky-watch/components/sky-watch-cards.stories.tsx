import type { Meta, StoryObj } from "@storybook/react-vite";

import { SkyWatchCards } from "./sky-watch-cards";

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
} satisfies Meta<typeof SkyWatchCards>;

export default meta;
type Story = StoryObj<typeof meta>;

// State 1: Location Not Set
export const LocationNotSet: Story = {
  args: {
    location: null,
    visibilitySummary: null,
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
};

// State 2: Objects Visible (Exciting!)
export const ObjectsVisible: Story = {
  args: {
    location: {
      latitude: 34.0522,
      longitude: -118.2437,
    },
    visibilitySummary: {
      visibleCount: 3,
      peakViewingStart: "9:30 PM",
      peakViewingEnd: "11:00 PM",
      moonPhase: "🌖 78%",
      moonCondition: "Moderate glare",
      telescopeCount: 2,
      binocularsCount: 1,
      nakedEyeCount: 0,
      bestAsteroid: {
        id: "2024-ab1",
        name: "2024 AB1",
        magnitude: 11.2,
        isPotentiallyHazardous: true,
        altitude: 45,
        azimuth: 180,
        distance: 0.05,
        bestViewingTime: new Date("2024-11-28T23:00:00"),
        equipment: "TELESCOPE",
      },
      visibleAsteroids: [],
    },
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
};

// State 2b: Objects Visible (No City Name - Lat/Lon Only)
export const ObjectsVisibleLatLonOnly: Story = {
  args: {
    location: {
      latitude: 34.0522,
      longitude: -118.2437,
    },
    visibilitySummary: {
      visibleCount: 5,
      peakViewingStart: "8:15 PM",
      peakViewingEnd: "12:30 AM",
      moonPhase: "🌑 2%",
      moonCondition: "Excellent conditions",
      telescopeCount: 3,
      binocularsCount: 2,
      nakedEyeCount: 0,
      bestAsteroid: {
        id: "2024-cd2",
        name: "2024 CD2",
        magnitude: 9.8,
        isPotentiallyHazardous: false,
        altitude: 45,
        azimuth: 180,
        distance: 0.05,
        bestViewingTime: new Date("2024-11-28T23:00:00"),
        equipment: "BINOCULARS",
      },
      visibleAsteroids: [],
    },
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
};

// State 3: No Objects Visible
export const NoObjectsVisible: Story = {
  args: {
    location: {
      latitude: 40.7128,
      longitude: -74.006,
    },
    visibilitySummary: {
      visibleCount: 0,
      peakViewingStart: "",
      peakViewingEnd: "",
      moonPhase: "🌕 Full moon",
      moonCondition: "Poor",
      telescopeCount: 0,
      binocularsCount: 0,
      nakedEyeCount: 0,
      visibleAsteroids: [],
      nextOpportunity: {
        date: "Tomorrow, Nov 29",
        asteroidName: "2024 CD2",
        time: "8:45 PM",
        equipment: "Telescope required",
      },
    },
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
};

// State 3b: No Objects Visible (No Next Opportunity)
export const NoObjectsNoOpportunity: Story = {
  args: {
    location: {
      latitude: 51.5074,
      longitude: -0.1278,
    },
    visibilitySummary: {
      visibleCount: 0,
      peakViewingStart: "",
      peakViewingEnd: "",
      moonPhase: "🌕 99%",
      moonCondition: "Very poor",
      telescopeCount: 0,
      binocularsCount: 0,
      nakedEyeCount: 0,
      visibleAsteroids: [],
      nextOpportunity: undefined,
    },
    onLocationRequest: () => console.log("Location requested"),
    onViewDetails: () => console.log("View details clicked"),
  },
};
