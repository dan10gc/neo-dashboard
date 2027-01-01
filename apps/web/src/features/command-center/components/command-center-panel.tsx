import type { CloseApproaches, Pass } from "@neo-monitor/api-contract";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, useRef, useState } from "react";

import { LazySection } from "@/components/lazy-section";

import { canShow, findOpenAsteroid } from "../find-open-asteroid";
import type { OpenPanel, PanelName } from "../hooks/use-panel";
import type { ShownClock } from "../timeline/create-timeline";

import type { ListPlace } from "./all-passes";
import { Panel, PanelBarButton } from "./panel";
import { TrueScaleBar } from "./true-scale-bar";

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

interface CommandCenterPanelProps {
  panel: OpenPanel | null;
  week: CloseApproaches | undefined;
  /** Such as "Updated 40m ago" */
  dataAge?: string;
  /** The week's dates, such as "Dec 26 – Jan 1", when it isn't this week's */
  earlierDates?: string;
  isWide: boolean;
  /** Whether the open asteroid is shown at true scale */
  isTrueScale?: boolean;
  /** Whether only a bar shows in place of the sheet, at true scale */
  isMinimized?: boolean;
  /** Keep the same object. The details read the time shown from it */
  timeline: ShownClock;
  onClose: () => void;
  onOpenAsteroid: (designation: string) => void;
  onGoToClosest: (pass: Pass) => void;
  onOpenTrueScale: () => void;
  onCloseTrueScale: () => void;
  onMinimizedChange: (isMinimized: boolean) => void;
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
  isTrueScale = false,
  isMinimized = false,
  timeline,
  onClose,
  onOpenAsteroid,
  onGoToClosest,
  onOpenTrueScale,
  onCloseTrueScale,
  onMinimizedChange,
  onReplaceWithPasses,
  onReturnFocus,
}: CommandCenterPanelProps) {
  const open = panel && canShow(panel, week) ? panel : null;

  // What it shows while it slides away
  const [shown, setShown] = useState<OpenPanel>(
    open ?? { name: "about", step: "" }
  );
  if (open && open.step !== shown.step) setShown(open);

  // As the content: what it was while it slides away
  const [wasTrueScale, setWasTrueScale] = useState(isTrueScale);
  if (open && isTrueScale !== wasTrueScale) setWasTrueScale(isTrueScale);
  const showsTrueScale = open ? isTrueScale : wasTrueScale;

  const barRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [shrinkRequest, setShrinkRequest] = useState(0);
  const [leftList, setLeftList] = useState<ListPlace & { step: string }>();

  const { pass, missingDesignation } = findOpenAsteroid(shown, week);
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

  const panelElement = (
    <Panel
      isOpen={open !== null && !isMinimized}
      isWide={isWide}
      title={PANELS[shown.name].title}
      subject={pass?.fullName ?? missingDesignation}
      opensAtHalfHeight={shown.name === "asteroid"}
      shrinkRequest={shrinkRequest}
      onMinimize={
        showsTrueScale && !isWide ? () => onMinimizedChange(true) : undefined
      }
      actions={
        // On phones, "Minimize" takes their place at true scale
        pass &&
        (isWide || !showsTrueScale) && (
          <>
            {passButton("Previous asteroid", passIndex - 1)}
            {passButton("Next asteroid", passIndex + 1)}
          </>
        )
      }
      contentKey={shown.step}
      scrollRef={scrollRef}
      onClose={onClose}
      onReturnFocus={() => {
        if (barRef.current) barRef.current.focus();
        else onReturnFocus(shown.name);
      }}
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
          <AsteroidDetails
            week={week}
            pass={pass}
            earlierDates={earlierDates}
            timeline={timeline}
            onGoToClosest={() => {
              // So the scene is in view
              setShrinkRequest((request) => request + 1);
              onGoToClosest(pass);
            }}
            isTrueScale={showsTrueScale}
            onOpenTrueScale={onOpenTrueScale}
            onCloseTrueScale={onCloseTrueScale}
          />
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

  return (
    <>
      {open && pass && isMinimized && (
        <TrueScaleBar
          ref={barRef}
          name={pass.fullName}
          onOpenDetails={() => onMinimizedChange(false)}
          onClose={onCloseTrueScale}
        />
      )}
      {panelElement}
    </>
  );
}
