import type { CloseApproaches } from "@neo-monitor/api-contract";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, useRef, useState } from "react";

import { LazySection } from "@/components/lazy-section";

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

/** The title, and what error reports call it */
const PANELS: Record<PanelName, { title: string; section: string }> = {
  passes: { title: "All passes", section: "all-passes" },
  about: { title: "About", section: "about" },
  asteroid: { title: "Asteroid", section: "asteroid-details" },
};

const findPassIndex = (
  panel: OpenPanel | null,
  week: CloseApproaches | undefined
) =>
  panel?.name === "asteroid"
    ? (week?.passes.findIndex(
        ({ designation }) => designation === panel.designation
      ) ?? -1)
    : -1;

/** Whether there is something to show. A reload or newer data can lose it */
const canShow = (panel: OpenPanel, week: CloseApproaches | undefined) => {
  if (panel.name === "about") return true;
  if (panel.name === "passes") return week !== undefined;
  return findPassIndex(panel, week) >= 0;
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

  const passIndex = findPassIndex(shown, week);
  const pass = week?.passes[passIndex];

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
      subject={pass?.fullName}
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
      </LazySection>
    </Panel>
  );
}
