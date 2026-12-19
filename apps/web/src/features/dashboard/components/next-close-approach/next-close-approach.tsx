import { useState } from "react";

import { Card } from "@/components/ui/card";
import { trackEvent } from "@/lib/analytics";
import type { NextApproachData } from "@/lib/transformers/transformers";

import { ApproachCounter } from "./approach-counter";
import { ApproachDetail } from "./approach-detail";
import { ApproachHeader } from "./approach-header";
import { CarouselNavigation } from "./carousel-navigation";


interface NextCloseApproachProps {
  asteroidData: NextApproachData[];
}

export function NextCloseApproach({ asteroidData }: NextCloseApproachProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Data is already filtered, sorted, and limited to 5 items by the hook
  const approaches = asteroidData;

  if (approaches.length === 0) {
    return (
      <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
        <h3 className="text-zinc-300 text-sm font-bold uppercase tracking-wider mb-4">
          Next Close Approaches
        </h3>
        <div className="text-center py-8 text-zinc-500">
          No approach data available
        </div>
      </Card>
    );
  }

  // A refetch can return fewer approaches than the selected position
  const currentIndex = Math.min(selectedIndex, approaches.length - 1);
  const currentApproach = approaches[currentIndex];
  const isPast = currentApproach.epoch_date_close_approach < Date.now();

  const handlePrevious = () => {
    const newIndex =
      currentIndex === 0 ? approaches.length - 1 : currentIndex - 1;
    trackEvent("carousel_navigation", {
      direction: "previous",
      from_position: currentIndex,
      to_position: newIndex,
    });
    setSelectedIndex(newIndex);
  };

  const handleNext = () => {
    const newIndex =
      currentIndex === approaches.length - 1 ? 0 : currentIndex + 1;
    trackEvent("carousel_navigation", {
      direction: "next",
      from_position: currentIndex,
      to_position: newIndex,
    });
    setSelectedIndex(newIndex);
  };

  const handleGoToIndex = (index: number) => {
    trackEvent("carousel_navigation", {
      direction: "jump",
      from_position: currentIndex,
      to_position: index,
    });
    setSelectedIndex(index);
  };

  return (
    <Card className="bg-zinc-800/50 border-2 border-zinc-700 p-6 rounded-sm">
      {/* Header */}
      <ApproachHeader
        currentIndex={currentIndex}
        totalApproaches={approaches.length}
        isPotentiallyHazardous={
          currentApproach.is_potentially_hazardous_asteroid
        }
      />

      {/* Current Approach Content - Single Column, Inline Layout */}
      <>
        <ApproachDetail currentApproach={currentApproach} />

        {/* Countdown Section */}
        <ApproachCounter
          isPast={isPast}
          epochDate={currentApproach.epoch_date_close_approach}
        />
      </>

      {/* Bottom Navigation */}
      <CarouselNavigation
        onGoToIndex={handleGoToIndex}
        currentIndex={currentIndex}
        totalApproaches={approaches.length}
        onNext={handleNext}
        onPrevious={handlePrevious}
      />
    </Card>
  );
}
