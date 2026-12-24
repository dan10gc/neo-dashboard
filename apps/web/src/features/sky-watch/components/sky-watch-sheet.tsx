import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LUNAR_DISTANCE_AU } from "@/lib/transformers";
import { formatAu } from "@/lib/units";

import type { VisibleAsteroid } from "../hooks/useAsteroidVisibility";
import type { ObserverLocation } from "../hooks/useObserverLocation";

import { Coordinates } from "./coordinates";
import { PhaLabel } from "./pha-label";

interface SkyWatchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: ObserverLocation;
  visibleAsteroids: VisibleAsteroid[];
  moonPhase: string;
  moonCondition: string;
  onClearLocation: () => void;
  /** Moves the focus back to the page, as the sheet has no trigger of its own */
  onCloseAutoFocus?: (event: Event) => void;
}

/** Lists what is visible tonight in detail. Only for when a location is set. */
export function SkyWatchSheet({
  open,
  onOpenChange,
  location,
  visibleAsteroids,
  moonPhase,
  moonCondition,
  onClearLocation,
  onCloseAutoFocus,
}: SkyWatchSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        onCloseAutoFocus={onCloseAutoFocus}
        className="w-full space-y-6 overflow-y-auto bg-card sm:max-w-2xl"
      >
        <SheetHeader>
          <SheetTitle className="section-title text-xl">Sky Watch</SheetTitle>
          <SheetDescription>Observable asteroids tonight</SheetDescription>
        </SheetHeader>

        <Section title="Your location">
          <div className="flex items-center justify-between gap-4">
            <Coordinates location={location} />
            <Button
              variant="outline"
              size="sm"
              aria-label="Clear location"
              onClick={onClearLocation}
            >
              Clear
            </Button>
          </div>
        </Section>

        <Section title="Observing conditions">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Fact label="Date">{formatDate(new Date())}</Fact>
            <Fact label="Moon phase">{moonPhase}</Fact>
            <Fact label="Conditions">
              <span className="capitalize">{moonCondition.toLowerCase()}</span>
            </Fact>
          </dl>
        </Section>

        <Section
          title="Observable tonight"
          detail={`${visibleAsteroids.length} ${
            visibleAsteroids.length === 1 ? "object" : "objects"
          }`}
        >
          {visibleAsteroids.length === 0 ? (
            <NoVisibleAsteroids moonPhase={moonPhase} />
          ) : (
            <ul className="divide-y divide-border">
              {visibleAsteroids.map((asteroid) => (
                <AsteroidDetails key={asteroid.id} asteroid={asteroid} />
              ))}
            </ul>
          )}
        </Section>

        <div className="space-y-4 border-t pt-6">
          <p className="text-sm text-subtle">
            Magnitude scale: lower values are brighter objects. The naked eye
            limit is about 6.0 mag, and objects above 10 mag need a telescope.
          </p>
          <ObservationTips />
        </div>
      </SheetContent>
    </Sheet>
  );
}

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatTime = (date: Date) =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

function AsteroidDetails({ asteroid }: { asteroid: VisibleAsteroid }) {
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <h4 className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-foreground">
        {asteroid.name}
        {asteroid.isPotentiallyHazardous && <PhaLabel />}
      </h4>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <Fact
          label="Magnitude"
          hint={
            <>
              <p className="mb-1 font-semibold text-foreground">
                Magnitude scale
              </p>
              <p>&lt;6: Naked eye</p>
              <p>6–10: Binoculars</p>
              <p>10–14: Telescope (8&quot;+)</p>
              <p>&gt;14: Large scope (12&quot;+)</p>
            </>
          }
        >
          {asteroid.magnitude.toFixed(1)}
        </Fact>
        <Fact
          label="Equipment"
          hint={
            <>
              <p className="mb-1 font-semibold text-foreground">
                Required equipment
              </p>
              <p>
                Minimum aperture needed for reliable observation at this
                magnitude
              </p>
            </>
          }
        >
          <span className="capitalize">{asteroid.equipment.toLowerCase()}</span>
        </Fact>
        {asteroid.bestViewingTime && (
          <Fact label="Optimal time">
            {formatTime(asteroid.bestViewingTime)}
          </Fact>
        )}
        {asteroid.altitude !== null && (
          <Fact label="Altitude">
            {asteroid.altitude.toFixed(0)}° above horizon
          </Fact>
        )}
        {asteroid.distance !== null && (
          <Fact label="Miss distance">
            {(asteroid.distance / LUNAR_DISTANCE_AU).toFixed(1)} LD
            <span className="hidden text-xs text-subtle sm:block">
              {formatAu(asteroid.distance)}
            </span>
          </Fact>
        )}
      </dl>
    </li>
  );
}

function NoVisibleAsteroids({ moonPhase }: { moonPhase: string }) {
  return (
    <div className="space-y-5">
      <p className="text-foreground">No observable objects tonight.</p>
      <TipList
        title="Analysis"
        tips={[
          `Moon: ${moonPhase} (glare interference)`,
          "All asteroids below magnitude threshold (<15 mag)",
          "Optimal viewing requires darker conditions",
        ]}
      />
      <TipList
        title="Next opportunity"
        tips={["Check back during new moon phase for best visibility"]}
      />
      <TipList
        title="Best viewing conditions"
        tips={[
          "New moon phase (0-25% illumination)",
          "PHAs are typically brighter targets",
          "Close approaches (<0.1 AU) increase brightness",
        ]}
      />
    </div>
  );
}

function ObservationTips() {
  return (
    <details>
      <summary className="eyebrow cursor-pointer font-bold hover:text-foreground">
        Observation tips
      </summary>
      <div className="mt-4 space-y-5">
        <TipList
          title="Best conditions"
          tips={[
            "New moon phase (0-25% illumination)",
            "Clear, dark skies away from city lights",
            "After midnight for darkest skies",
            "Allow 20-30 minutes for eyes to adjust",
          ]}
        />
        <TipList
          title="Equipment guide"
          tips={[
            "Mag <6: Naked eye (exceptional)",
            "Mag 6-10: Binoculars sufficient",
            'Mag 10-14: 8" telescope recommended',
            'Mag >14: 12"+ telescope required',
          ]}
        />
        <TipList
          title="Tracking tips"
          tips={[
            "Asteroids move slowly against star background",
            "Use red flashlight to preserve night vision",
            "PHAs are typically brighter than average",
          ]}
        />
      </div>
    </details>
  );
}

interface SectionProps {
  title: string;
  /** Shown at the end of the title's row */
  detail?: string;
  children: ReactNode;
}

function Section({ title, detail, children }: SectionProps) {
  return (
    <section className="border-t pt-6">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="section-title text-sm">{title}</h3>
        {detail && <span className="text-sm text-subtle">{detail}</span>}
      </div>
      {children}
    </section>
  );
}

interface FactProps {
  label: string;
  /** Explains the value on hover */
  hint?: ReactNode;
  children: ReactNode;
}

function Fact({ label, hint, children }: FactProps) {
  return (
    <div className="group relative">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 font-mono text-foreground">
        {children}
        {hint && (
          <div className="absolute bottom-full left-0 z-10 mb-2 hidden w-full max-w-48 rounded-md border bg-popover p-3 font-sans text-xs text-muted-foreground group-hover:block">
            {hint}
          </div>
        )}
      </dd>
    </div>
  );
}

function TipList({ title, tips }: { title: string; tips: string[] }) {
  return (
    <div>
      <h4 className="eyebrow mb-2">{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-subtle">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </div>
  );
}
