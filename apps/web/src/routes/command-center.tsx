import type { Pass } from "@neo-monitor/api-contract";
import { useEffect, useMemo, useRef, useState } from "react";

import { AlertBar } from "@/features/command-center/components/alert-bar";
import { AlertCard } from "@/features/command-center/components/alert-card";
import {
  AlertBarPlaceholder,
  AlertCardPlaceholder,
} from "@/features/command-center/components/alert-placeholder";
import { CommandCenterFooter } from "@/features/command-center/components/command-center-footer";
import { CommandCenterHeader } from "@/features/command-center/components/command-center-header";
import { CommandCenterPanel } from "@/features/command-center/components/command-center-panel";
import { DataNotice } from "@/features/command-center/components/data-notice";
import { SceneMessage } from "@/features/command-center/components/scene-message";
import {
  canShow,
  findOpenAsteroid,
} from "@/features/command-center/find-open-asteroid";
import { useCovered } from "@/features/command-center/hooks/use-covered";
import { usePanel } from "@/features/command-center/hooks/use-panel";
import { useTrueScale } from "@/features/command-center/hooks/use-true-scale";
import { useWeek } from "@/features/command-center/hooks/use-week";
import { SceneArea } from "@/features/command-center/scene/scene-area";
import { Timeline, TimelinePlaceholder } from "@/features/command-center/timeline/timeline";
import { useTimeline } from "@/features/command-center/timeline/use-timeline";
import { WIDE_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { assessCloseApproaches, describeScene } from "@/lib/transformers";

/**
 * The page at `/`. It fills the window and doesn't scroll, except in very short ones
 * (`tiny`), where the scene keeps its height: see docs/adr/0006.
 */
export function CommandCenterRoute() {
  const {
    week,
    now,
    dataAge,
    earlierDates,
    isLoading,
    isUnavailable,
    tryAgain,
  } = useWeek();
  const isWide = useMediaQuery(WIDE_QUERY);
  const {
    panel,
    isLinkedAsteroid,
    toggle,
    close,
    openAsteroid,
    openFromScene,
    openTrueScale,
    closeTrueScale,
    replaceWithPasses,
  } = usePanel(week !== undefined);
  const openPanel = panel && canShow(panel, week) ? panel.name : null;
  const openPass = findOpenAsteroid(panel, week).pass;
  const selected = openPass?.designation ?? null;

  const { isTrueScale, isBar, setIsMinimized } = useTrueScale({
    panel,
    pass: openPass,
    hasWeek: week !== undefined,
    isWide,
    onLostPath: closeTrueScale,
  });
  const covered = useCovered(isBar ? null : openPanel, isWide);

  // A sheet covers the timeline. A drawer and the bar don't
  const timeline = useTimeline(
    week,
    now,
    !isWide && openPanel !== null && !isBar
  );
  const [turnRequest, setTurnRequest] = useState(0);
  const goToClosest = (pass: Pass) => {
    timeline.moveTo(Date.parse(pass.closestAt), { isAnnounced: true });
    setTurnRequest((request) => request + 1);
  };
  const passesButtonRef = useRef<HTMLButtonElement>(null);
  const aboutButtonRef = useRef<HTMLButtonElement>(null);
  const tryAgainRef = useRef<HTMLButtonElement>(null);

  const assessment = week && assessCloseApproaches(week);
  const sceneContent = useMemo(
    () => week && describeScene(week, earlierDates),
    [week, earlierDates]
  );

  // Otherwise the list or an asteroid would open again by itself with the next
  // week. A link still opens its asteroid when the first week loads late
  const hasHadWeek = useRef(false);
  useEffect(() => {
    if (week) hasHadWeek.current = true;
    if (!isUnavailable || !panel || panel.name === "about") return;
    if (!isLinkedAsteroid || hasHadWeek.current) close();
  });

  return (
    <div className="relative flex h-dvh flex-col tiny:h-auto tiny:min-h-dvh bg-background text-foreground">
      <CommandCenterHeader
        trackedCount={week?.passes.length}
        dataAge={dataAge}
        openPanel={panel?.name ?? null}
        onTogglePanel={toggle}
        passesButtonRef={passesButtonRef}
        aboutButtonRef={aboutButtonRef}
      />
      <DataNotice dates={earlierDates} />
      {/* Clipped, so the drawer can slide in without widening the page. Sideways the
          alert leaves it for the footer's line, so `main` can't be its parent there */}
      <main className="relative isolate flex min-h-0 flex-1 flex-col overflow-clip sideways:static wide:flex-row tiny:flex-auto tiny:wide:flex-[1_0_14.5rem]">
        {isWide && !isUnavailable && (
          // Scrolls by itself in windows too short for the card
          <div className="w-99 shrink-0 overflow-y-auto p-6">
            {assessment ? (
              <AlertCard assessment={assessment} earlierDates={earlierDates} />
            ) : (
              <AlertCardPlaceholder />
            )}
          </div>
        )}
        <div className="relative flex min-h-0 flex-1 flex-col tiny:min-h-50">
          {/* Stays when there is a week, so its next message is announced */}
          <SceneMessage
            isLoading={isLoading}
            isUnavailable={isUnavailable}
            onTryAgain={tryAgain}
            tryAgainRef={tryAgainRef}
          />
          {sceneContent && (
            <SceneArea
              content={sceneContent}
              shownTime={timeline}
              selected={selected}
              turnRequest={turnRequest}
              isTrueScale={isTrueScale}
              covered={covered}
              onSelect={openFromScene}
            />
          )}
        </div>
        {/* At true scale the asteroid's own bar takes its place */}
        {!isWide &&
          !isUnavailable &&
          !isBar &&
          (assessment ? (
            <AlertBar
              assessment={assessment}
              earlierDates={earlierDates}
              // Its sheet covers the timeline too
              onOpen={() => timeline.pause()}
            />
          ) : (
            <AlertBarPlaceholder />
          ))}
        <CommandCenterPanel
          panel={panel}
          week={week}
          dataAge={dataAge}
          earlierDates={earlierDates}
          isWide={isWide}
          isTrueScale={isTrueScale}
          isMinimized={isBar}
          timeline={timeline}
          onClose={close}
          onOpenAsteroid={openAsteroid}
          onGoToClosest={goToClosest}
          onOpenTrueScale={openTrueScale}
          onCloseTrueScale={closeTrueScale}
          onMinimizedChange={setIsMinimized}
          onReplaceWithPasses={replaceWithPasses}
          onReturnFocus={(closed) => {
            const opener = closed === "about" ? aboutButtonRef : passesButtonRef;
            // Without data, "All passes" has gone from the header
            (opener.current ?? tryAgainRef.current)?.focus();
          }}
        />
      </main>
      {week ? (
        <Timeline timeline={timeline} week={week} now={now} selected={selected} />
      ) : (
        // Not during "Try again", where it would move the message
        isLoading && !isUnavailable && <TimelinePlaceholder />
      )}
      <CommandCenterFooter />
    </div>
  );
}
