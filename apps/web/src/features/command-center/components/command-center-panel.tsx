import type { CloseApproaches } from "@neo-monitor/api-contract";
import { lazy, useState } from "react";

import { LazySection } from "@/components/lazy-section";

import type { PanelName } from "../hooks/use-panel";

import { Panel } from "./panel";

const AllPasses = lazy(() =>
  import("./all-passes").then((m) => ({ default: m.AllPasses }))
);
const About = lazy(() => import("./about").then((m) => ({ default: m.About })));

const TITLES: Record<PanelName, string> = {
  passes: "All passes",
  about: "About",
};

interface CommandCenterPanelProps {
  panel: PanelName | null;
  week: CloseApproaches | undefined;
  isWide: boolean;
  onClose: () => void;
  onReturnFocus: (closed: PanelName) => void;
}

/** The drawer or sheet of the page at `/`. Its frame is ready before its content. */
export function CommandCenterPanel({
  panel,
  week,
  isWide,
  onClose,
  onReturnFocus,
}: CommandCenterPanelProps) {
  // Without the week there is nothing to list, such as after a reload
  const open = panel === "passes" && !week ? null : panel;

  // What it shows while it slides away
  const [shown, setShown] = useState<PanelName>(open ?? "about");
  if (open && open !== shown) setShown(open);

  return (
    <Panel
      isOpen={open !== null}
      isWide={isWide}
      title={TITLES[shown]}
      onClose={onClose}
      onReturnFocus={() => onReturnFocus(shown)}
    >
      <LazySection
        key={shown}
        name={shown === "passes" ? "all-passes" : "about"}
        skeleton={<p className="pt-6 text-muted-foreground">Loading…</p>}
      >
        {shown === "passes" ? (
          week && <AllPasses passes={week.passes} />
        ) : (
          <About checkedAt={week?.checkedAt} />
        )}
      </LazySection>
    </Panel>
  );
}
