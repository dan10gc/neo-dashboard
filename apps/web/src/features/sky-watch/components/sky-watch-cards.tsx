import { MapPin, MapPinOff } from "lucide-react";
import type { ReactNode, Ref } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { VisibilitySummary } from "../hooks/useAsteroidVisibility";
import type {
  LocationState,
  ObserverLocation,
} from "../hooks/useObserverLocation";

import { PhaLabel } from "./pha-label";
import { SkyWatchCardHeader } from "./sky-watch-card-header";

const LOCATION_PROBLEMS: Partial<Record<LocationState, string>> = {
  denied:
    "Location access is blocked. Allow it in your browser's site settings, then try again.",
  error: "We couldn't get your location. Try again.",
};

interface SkyWatchCardsProps {
  location: ObserverLocation | null;
  locationState: LocationState;
  visibilitySummary?: VisibilitySummary | null;
  /** The card's button, whichever one it currently has */
  buttonRef?: Ref<HTMLButtonElement>;
  onLocationRequest: () => void;
  onViewDetails: () => void;
}

export function SkyWatchCards({
  location,
  locationState,
  visibilitySummary,
  buttonRef,
  onLocationRequest,
  onViewDetails,
}: SkyWatchCardsProps) {
  const hasVisibleObjects = Boolean(visibilitySummary?.visibleCount);
  const isLoading = !location && locationState === "loading";

  const renderContent = () => {
    if (!location) return <NoLocation locationState={locationState} />;
    if (!visibilitySummary) return null;
    return hasVisibleObjects ? (
      <VisibleObjects visibilitySummary={visibilitySummary} />
    ) : (
      <NoVisibleObjects visibilitySummary={visibilitySummary} />
    );
  };

  const renderLabel = () => {
    if (location) {
      return hasVisibleObjects
        ? "View Observable Objects"
        : "View 7-Day Forecast";
    }
    return (
      <>
        <MapPin aria-hidden />
        {isLoading ? "Getting your location…" : "Use my location"}
      </>
    );
  };

  const handleClick = () => {
    if (isLoading) return;
    if (location) onViewDetails();
    else onLocationRequest();
  };

  return (
    <Card className="p-6">
      <SkyWatchCardHeader location={location} />
      {renderContent()}
      {/* One button for every state, so it keeps the keyboard focus when the
          state changes. `disabled` would lose the focus too. */}
      <Button
        ref={buttonRef}
        size="lg"
        aria-disabled={isLoading}
        onClick={handleClick}
        className="mt-auto w-full aria-disabled:cursor-default aria-disabled:opacity-60"
      >
        {renderLabel()}
      </Button>
    </Card>
  );
}

function NoLocation({ locationState }: { locationState: LocationState }) {
  const problem = LOCATION_PROBLEMS[locationState];

  return (
    <div className="text-base leading-relaxed text-pretty text-muted-foreground">
      {!problem && (
        <p>
          See which of this week&apos;s asteroids are above your horizon after
          dark. Your location stays in this browser.
        </p>
      )}
      {/* Always here, as screen readers only announce changes to it */}
      <div role="status">
        {problem && (
          <p className="flex gap-3 text-foreground">
            <MapPinOff
              aria-hidden
              className="mt-1 size-5 shrink-0 text-subtle"
            />
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}

interface VisibilityStateProps {
  visibilitySummary: VisibilitySummary;
}

function VisibleObjects({ visibilitySummary }: VisibilityStateProps) {
  const {
    visibleCount,
    peakViewingStart,
    peakViewingEnd,
    moonPhase,
    moonCondition,
    telescopeCount,
    binocularsCount,
    bestAsteroid,
  } = visibilitySummary;

  return (
    <>
      <div>
        <p className="font-mono text-4xl font-bold text-foreground">
          {visibleCount}
        </p>
        <p className="eyebrow mt-1">Objects observable tonight</p>
      </div>

      <dl className="space-y-2 text-sm">
        <Fact label="Best viewing">
          {peakViewingStart} – {peakViewingEnd}
        </Fact>
        <Fact label="Moon">{moonPhase}</Fact>
        <Fact label="Conditions">
          <span className="capitalize">{moonCondition.toLowerCase()}</span>
        </Fact>
        {telescopeCount > 0 && (
          <Fact label="Telescope (8&quot;+)">{telescopeCount}</Fact>
        )}
        {binocularsCount > 0 && (
          <Fact label="Binoculars">{binocularsCount}</Fact>
        )}
        {bestAsteroid && (
          <Fact label="Primary target">
            {bestAsteroid.name}{" "}
            <span className="whitespace-nowrap text-subtle">
              mag {bestAsteroid.magnitude.toFixed(1)}
            </span>
            {bestAsteroid.isPotentiallyHazardous && (
              <>
                {" "}
                <PhaLabel />
              </>
            )}
          </Fact>
        )}
      </dl>
    </>
  );
}

function NoVisibleObjects({ visibilitySummary }: VisibilityStateProps) {
  const { moonPhase, moonCondition, nextOpportunity } = visibilitySummary;

  return (
    <>
      <p className="text-base leading-relaxed text-muted-foreground">
        No observable objects in the current viewing window.
      </p>

      <dl className="space-y-2 text-sm">
        <Fact label="Moon">{moonPhase}</Fact>
        <Fact label="Conditions">
          <span className="capitalize">{moonCondition.toLowerCase()}</span>
        </Fact>
        {nextOpportunity && (
          <Fact label="Next opportunity">
            {nextOpportunity.date}, {nextOpportunity.time}
            <br />
            {nextOpportunity.asteroidName}
            <br />
            <span className="text-subtle">{nextOpportunity.equipment}</span>
          </Fact>
        )}
      </dl>
    </>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="eyebrow shrink-0">{label}</dt>
      <dd className="text-right font-mono text-foreground">{children}</dd>
    </div>
  );
}
