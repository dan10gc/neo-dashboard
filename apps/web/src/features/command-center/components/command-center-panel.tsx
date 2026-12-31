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

const TITLES: Record<PanelName, string> = {
  passes: "All passes",
  about: "About",
  asteroid: "Asteroid",
};

const SECTION_NAMES: Record<PanelName, string> = {
  passes: "all-passes",
  about: "about",
  asteroid: "asteroid-details",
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

/** Whether there is something to show. A reload can lose the week or the asteroid */
const canShow = (panel: OpenPanel, week: CloseApproaches | undefined) => {
  if (panel.name === "about") return true;
  if (panel.name === "passes") return week !== undefined;
  return findPassIndex(panel, week) >= 0;
};

interface CommandCenterPanelProps {
  panel: OpenPanel | null;
  week: CloseApproaches | undefined;
  isWide: boolean;
  onClose: () => void;
  onOpenAsteroid: (designation: string) => void;
  onReturnFocus: (closed: PanelName) => void;
}

/** The drawer or sheet of the page at `/`. Its frame is ready before its content. */
export function CommandCenterPanel({
  panel,
  week,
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
      title={TITLES[shown.name]}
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
        name={SECTION_NAMES[shown.name]}
        skeleton={<p className="pt-6 text-muted-foreground">Loading…</p>}
      >
        {shown.name === "about" && <About checkedAt={week?.checkedAt} />}
        {shown.name === "passes" && week && (
          <AllPasses
            passes={week.passes}
            scrollRef={scrollRef}
            initialPlace={leftList?.step === shown.step ? leftList : undefined}
            onPick={(place) => {
              setLeftList({ ...place, step: shown.step });
              onOpenAsteroid(place.designation);
            }}
          />
        )}
        {week && pass && <AsteroidDetails week={week} pass={pass} />}
      </LazySection>
    </Panel>
  );
}
