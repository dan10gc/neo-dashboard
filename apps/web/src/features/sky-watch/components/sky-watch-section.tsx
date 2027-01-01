import { useEffect, useReducer, useRef, useState } from "react";

import type { SkyWatchAsteroid } from "@/lib/transformers/transformers";

import { useAsteroidVisibility } from "../hooks/useAsteroidVisibility";
import { useMoonInfo } from "../hooks/useMoonInfo";
import { useObserverLocation } from "../hooks/useObserverLocation";

import { SkyWatchCards } from "./sky-watch-cards";
import { SkyWatchSheet } from "./sky-watch-sheet";

const REFRESH_INTERVAL = 60 * 1000;

interface SkyWatchSectionProps {
  asteroids: SkyWatchAsteroid[] | undefined;
}

/** The Sky Watch card and its sheet, with the state they share. */
export function SkyWatchSection({ asteroids }: SkyWatchSectionProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { location, locationState, requestLocation, clearLocation } =
    useObserverLocation();

  // The sheet needs a location, which can also be cleared in another tab.
  // Without this it would open again as soon as there is a new location.
  if (!location && sheetOpen) setSheetOpen(false);

  const cardButtonRef = useRef<HTMLButtonElement>(null);
  const focusCard = (event: Event) => {
    event.preventDefault();
    cardButtonRef.current?.focus();
  };

  // Visibility depends on whether it is dark right now, so keep it up to date
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    const interval = setInterval(refresh, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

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
        locationState={locationState}
        visibilitySummary={visibilitySummary}
        buttonRef={cardButtonRef}
        onLocationRequest={() => void requestLocation()}
        onViewDetails={() => setSheetOpen(true)}
      />
      {location && (
        <SkyWatchSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          location={location}
          visibleAsteroids={visibilitySummary?.visibleAsteroids || []}
          moonPhase={moonPhase}
          moonCondition={moonCondition}
          onClearLocation={clearLocation}
          onCloseAutoFocus={focusCard}
        />
      )}
    </>
  );
}
