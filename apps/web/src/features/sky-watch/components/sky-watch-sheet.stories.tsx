import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { SkyWatchSheet } from "./sky-watch-sheet";

const meta: Meta<typeof SkyWatchSheet> = {
  title: "Features/Sky Watch/Sky Watch Sheet",
  component: SkyWatchSheet,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof SkyWatchSheet>;

// Wrapper component to handle open/close state
function SheetWrapper(props: Omit<React.ComponentProps<typeof SkyWatchSheet>, "open" | "onOpenChange">) {
  const [open, setOpen] = useState(true);

  return (
    <div className="bg-zinc-950 min-h-screen p-8">
      <Button onClick={() => setOpen(true)} className="bg-cyan-600 hover:bg-cyan-700">
        Open Sky Watch Sheet
      </Button>
      <SkyWatchSheet {...props} open={open} onOpenChange={setOpen} />
    </div>
  );
}

// Mock data
const mockLocation = {
  latitude: 34.0522,
  longitude: -118.2437,
};

const mockVisibleAsteroids = [
  {
    id: "1",
    name: "2024 AB1",
    magnitude: 11.2,
    isPotentiallyHazardous: true,
    altitude: 42,
    azimuth: 180,
    distance: 0.0523,
    bestViewingTime: new Date("2024-11-28T21:42:00"),
    equipment: "TELESCOPE",
  },
  {
    id: "2",
    name: "2024 CD2",
    magnitude: 12.8,
    isPotentiallyHazardous: false,
    altitude: 38,
    azimuth: 135,
    distance: 0.0891,
    bestViewingTime: new Date("2024-11-28T22:15:00"),
    equipment: "TELESCOPE",
  },
  {
    id: "3",
    name: "2024 EF3",
    magnitude: 9.8,
    isPotentiallyHazardous: false,
    altitude: 55,
    azimuth: 270,
    distance: 0.0234,
    bestViewingTime: new Date("2024-11-28T20:30:00"),
    equipment: "BINOCULARS",
  },
];

/**
 * Sheet with multiple visible asteroids - ideal observing conditions
 */
export const MultipleVisible: Story = {
  render: () => (
    <SheetWrapper
      location={mockLocation}
      locationState="granted"
      onRequestLocation={() => console.log("Request location")}
      visibleAsteroids={mockVisibleAsteroids}
      moonPhase="Waxing Crescent"
      moonCondition="EXCELLENT"
      onClearLocation={() => console.log("Clear location")}
    />
  ),
};

/**
 * Sheet with one visible asteroid
 */
export const SingleVisible: Story = {
  render: () => (
    <SheetWrapper
      location={mockLocation}
      locationState="granted"
      onRequestLocation={() => console.log("Request location")}
      visibleAsteroids={[mockVisibleAsteroids[0]]}
      moonPhase="New Moon"
      moonCondition="EXCELLENT"
      onClearLocation={() => console.log("Clear location")}
    />
  ),
};

/**
 * Sheet with no visible asteroids
 */
export const NoVisible: Story = {
  render: () => (
    <SheetWrapper
      location={mockLocation}
      locationState="granted"
      onRequestLocation={() => console.log("Request location")}
      visibleAsteroids={[]}
      moonPhase="Full Moon"
      moonCondition="VERY POOR"
      onClearLocation={() => console.log("Clear location")}
    />
  ),
};

/**
 * Sheet with moderate moon conditions
 */
export const ModerateConditions: Story = {
  render: () => (
    <SheetWrapper
      location={mockLocation}
      locationState="granted"
      onRequestLocation={() => console.log("Request location")}
      visibleAsteroids={mockVisibleAsteroids}
      moonPhase="Waxing Gibbous"
      moonCondition="MODERATE"
      onClearLocation={() => console.log("Clear location")}
    />
  ),
};

/**
 * Sheet with poor observing conditions
 */
export const PoorConditions: Story = {
  render: () => (
    <SheetWrapper
      location={mockLocation}
      locationState="granted"
      onRequestLocation={() => console.log("Request location")}
      visibleAsteroids={mockVisibleAsteroids.slice(0, 1)}
      moonPhase="Waning Gibbous"
      moonCondition="POOR"
      onClearLocation={() => console.log("Clear location")}
    />
  ),
};

/**
 * Sheet with many asteroids (stress test)
 */
export const ManyAsteroids: Story = {
  render: () => {
    const manyAsteroids = Array.from({ length: 12 }, (_, i) => ({
      id: `asteroid-${i}`,
      name: `2024 ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + ((i + 1) % 26))}${i + 1}`,
      magnitude: 8 + Math.random() * 6,
      isPotentiallyHazardous: Math.random() > 0.7,
      altitude: 20 + Math.random() * 60,
      azimuth: Math.random() * 360,
      distance: 0.02 + Math.random() * 0.1,
      bestViewingTime: new Date(`2024-11-28T${20 + Math.floor(Math.random() * 4)}:${Math.floor(Math.random() * 60)}:00`),
      equipment: i % 3 === 0 ? "BINOCULARS" : "TELESCOPE",
    }));

    return (
      <SheetWrapper
        location={mockLocation}
        locationState="granted"
        onRequestLocation={() => console.log("Request location")}
        visibleAsteroids={manyAsteroids}
        moonPhase="First Quarter"
        moonCondition="GOOD"
        onClearLocation={() => console.log("Clear location")}
      />
    );
  },
};
