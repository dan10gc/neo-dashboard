import { useRef } from "react";

import { AlertBar } from "@/features/command-center/components/alert-bar";
import { AlertCard } from "@/features/command-center/components/alert-card";
import {
  AlertBarPlaceholder,
  AlertCardPlaceholder,
} from "@/features/command-center/components/alert-placeholder";
import { CommandCenterFooter } from "@/features/command-center/components/command-center-footer";
import { CommandCenterHeader } from "@/features/command-center/components/command-center-header";
import { CommandCenterPanel } from "@/features/command-center/components/command-center-panel";
import { usePanel } from "@/features/command-center/hooks/use-panel";
import { useCloseApproachesQuery } from "@/hooks/useCloseApproachesQuery";
import { WIDE_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { assessCloseApproaches } from "@/lib/transformers";

/** The page at `/`. It fills the window and doesn't scroll: see docs/adr/0006. */
export function CommandCenterRoute() {
  const { data, isLoading } = useCloseApproachesQuery();
  const isWide = useMediaQuery(WIDE_QUERY);
  const { panel, toggle, close, openAsteroid } = usePanel();
  const passesButtonRef = useRef<HTMLButtonElement>(null);
  const aboutButtonRef = useRef<HTMLButtonElement>(null);

  const assessment = data && assessCloseApproaches(data);
  // Without a connection the request waits, so there is no data and no error
  const hasFailed = !data && !isLoading;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <CommandCenterHeader
        trackedCount={data?.passes.length}
        openPanel={panel?.name}
        onTogglePanel={toggle}
        passesButtonRef={passesButtonRef}
        aboutButtonRef={aboutButtonRef}
      />
      {/* Clipped, so the drawer can slide in without widening the page */}
      <main className="relative isolate flex min-h-0 flex-1 flex-col overflow-clip wide:flex-row">
        {isWide && !hasFailed && (
          // Scrolls by itself in windows too short for the card
          <div className="w-99 shrink-0 overflow-y-auto p-6">
            {assessment ? (
              <AlertCard assessment={assessment} />
            ) : (
              <AlertCardPlaceholder />
            )}
          </div>
        )}
        {/* The scene goes here. Always rendered, so screen readers announce
            the message when it changes */}
        <div
          role="status"
          className="flex min-h-0 flex-1 items-center justify-center p-6 text-center text-balance text-muted-foreground"
        >
          {isLoading && "Loading this week's asteroids…"}
          {hasFailed &&
            "This week's asteroids couldn't load. Reload the page to try again."}
        </div>
        {!isWide &&
          !hasFailed &&
          (assessment ? (
            <AlertBar assessment={assessment} />
          ) : (
            <AlertBarPlaceholder />
          ))}
        <CommandCenterPanel
          panel={panel}
          week={data}
          isWide={isWide}
          onClose={close}
          onOpenAsteroid={openAsteroid}
          onReturnFocus={(closed) =>
            (closed === "about" ? aboutButtonRef : passesButtonRef).current?.focus()
          }
        />
      </main>
      <CommandCenterFooter />
    </div>
  );
}
