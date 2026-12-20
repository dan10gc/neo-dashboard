import { useState } from "react";

import type { AsteroidTableRow } from "@/lib/transformers/transformers";

import { useAsteroidVisibility } from "../hooks/useAsteroidVisibility";
import { useMoonInfo } from "../hooks/useMoonInfo";
import { useObserverLocation } from "../hooks/useObserverLocation";

import { SkyWatchCards } from "./sky-watch-cards";
import { SkyWatchSheet } from "./sky-watch-sheet";

interface SkyWatchSectionProps {
  asteroids: AsteroidTableRow[] | undefined;
}

/** The Sky Watch card and its sheet, with the state they share. */
export function SkyWatchSection({ asteroids }: SkyWatchSectionProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { location, locationState, requestLocation, clearLocation } =
    useObserverLocation();

  // Must be a new date on every render while the visibility calculation
  // changes the date it is given (#83)
  const observationDate = new Date();

  const moonInfo = useMoonInfo(observationDate, location);
  const moonPhase = moonInfo?.phase || "Unknown";
  const moonCondition = moonInfo?.condition || "UNKNOWN";

  const visibilitySummary = useAsteroidVisibility(
    asteroids,
    location,
    observationDate,
    moonPhase,
    moonCondition
  );

  return (
    <>
      <SkyWatchCards
        location={location}
        visibilitySummary={visibilitySummary}
        onLocationRequest={requestLocation}
        onViewDetails={() => setSheetOpen(true)}
      />
      <SkyWatchSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        location={location}
        locationState={locationState}
        visibleAsteroids={visibilitySummary?.visibleAsteroids || []}
        moonPhase={moonPhase}
        moonCondition={moonCondition}
        onRequestLocation={requestLocation}
        onClearLocation={clearLocation}
      />
    </>
  );
}
