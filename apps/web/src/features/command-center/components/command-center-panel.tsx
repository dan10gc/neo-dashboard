import type { CloseApproaches } from "@neo-monitor/api-contract";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, useRef, useState } from "react";

import { LazySection } from "@/components/lazy-section";
import { findLinkedPass, parseDesignation } from "@/lib/asteroid-link";

import type { OpenPanel, PanelName } from "../hooks/use-panel";

import type { ListPlace } from "./all-passes";
import { Panel, PanelBarButton } from "./panel";

const AllPasses = lazy(() =>
  import("./all-passes").then((m) => ({ default: m.AllPasses }))
);
const About = lazy(() => import("./about").then((m) => ({ default: m.About })));
const AsteroidDetails = lazy(() =>
  import("./asteroid-details").then((m) => ({ default: m.AsteroidDetails }))
);
const AsteroidNotInWeek = lazy(() =>
  import("./asteroid-not-in-week").then((m) => ({
    default: m.AsteroidNotInWeek,
  }))
);

/** The title, and what error reports call it */
const PANELS: Record<PanelName, { title: string; section: string }> = {
  passes: { title: "All passes", section: "all-passes" },
  about: { title: "About", section: "about" },
  asteroid: { title: "Asteroid", section: "asteroid-details" },
};

/** The asteroid's pass, or its checked designation when the week doesn't have it */
const findAsteroid = (panel: OpenPanel, week: CloseApproaches | undefined) => {
  if (panel.name !== "asteroid" || !week) return {};
  const pass = findLinkedPass(week.passes, panel.param);
  return pass
    ? { pass }
    : { missingDesignation: parseDesignation(panel.param) ?? undefined };
};

/** Whether there is something to show. A link can have any text */
const canShow = (panel: OpenPanel, week: CloseApproaches | undefined) => {
  if (panel.name === "about") return true;
  if (panel.name === "passes") return week !== undefined;
  const { pass, missingDesignation } = findAsteroid(panel, week);
  return pass !== undefined || missingDesignation !== undefined;
};

interface CommandCenterPanelProps {
  panel: OpenPanel | null;
  week: CloseApproaches | undefined;
  /** Such as "Updated 40m ago" */
  dataAge?: string;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  isWide: boolean;
  onClose: () => void;
  onOpenAsteroid: (designation: string) => void;
  /** From the message that an asteroid isn't in the week */
  onReplaceWithPasses: () => void;
  onReturnFocus: (closed: PanelName) => void;
}

/** The drawer or sheet of the page at `/`. Its frame is ready before its content. */
export function CommandCenterPanel({
  panel,
  week,
  dataAge,
  earlierDates,
  isWide,
  onClose,
  onOpenAsteroid,
  onReplaceWithPasses,
  onReturnFocus,
}: CommandCenterPanelProps) {
  const open = panel && canShow(panel, week) ? panel : null;

  // What it shows while it slides away
  const [shown, setShown] = useState<OpenPanel>(
    open ?? { name: "about", step: "" }
  );
  if (open && open.step !== shown.step) setShown(open);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [leftList, setLeftList] = useState<ListPlace & { step: string }>();

  const { pass, missingDesignation } = findAsteroid(shown, week);
  const passIndex = pass && week ? week.passes.indexOf(pass) : -1;

  const passButton = (label: string, neighbour: number) => {
    const target = week?.passes[neighbour];
    return (
      <PanelBarButton
        aria-label={label}
        // Not `disabled`, which would drop the focus at either end
        aria-disabled={!target}
        onClick={() => target && onOpenAsteroid(target.designation)}
      >
        {neighbour < passIndex ? (
          <ChevronLeft aria-hidden className="size-5" />
        ) : (
          <ChevronRight aria-hidden className="size-5" />
        )}
      </PanelBarButton>
    );
  };

  return (
    <Panel
      isOpen={open !== null}
      isWide={isWide}
      title={PANELS[shown.name].title}
      subject={pass?.fullName ?? missingDesignation}
      opensAtHalfHeight={shown.name === "asteroid"}
      actions={
        pass && (
          <>
            {passButton("Previous asteroid", passIndex - 1)}
            {passButton("Next asteroid", passIndex + 1)}
          </>
        )
      }
      contentKey={shown.step}
      scrollRef={scrollRef}
      onClose={onClose}
      onReturnFocus={() => onReturnFocus(shown.name)}
    >
      <LazySection
        name={PANELS[shown.name].section}
        skeleton={<p className="pt-6 text-muted-foreground">Loading…</p>}
      >
        {shown.name === "about" && <About dataAge={dataAge} />}
        {shown.name === "passes" && week && (
          <AllPasses
            passes={week.passes}
            earlierDates={earlierDates}
            scrollRef={scrollRef}
            initialPlace={leftList?.step === shown.step ? leftList : undefined}
            onPick={(place) => {
              setLeftList({ ...place, step: shown.step });
              onOpenAsteroid(place.designation);
            }}
          />
        )}
        {week && pass && (
          <AsteroidDetails week={week} pass={pass} earlierDates={earlierDates} />
        )}
        {missingDesignation && (
          <AsteroidNotInWeek
            designation={missingDesignation}
            earlierDates={earlierDates}
            onSeePasses={onReplaceWithPasses}
          />
        )}
      </LazySection>
    </Panel>
  );
}
