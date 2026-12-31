import type { RefObject } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SceneMessageProps {
  isLoading: boolean;
  /** Stays true during "Try again", so the button keeps the focus */
  isUnavailable: boolean;
  onTryAgain: () => void;
  tryAgainRef?: RefObject<HTMLButtonElement | null>;
}

/** What the page says in place of the scene while there is no week to show */
export const SceneMessage = ({
  isLoading,
  isUnavailable,
  onTryAgain,
  tryAgainRef,
}: SceneMessageProps) => (
  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-6">
    {/* Always rendered, so screen readers announce the text when it changes */}
    <div
      role="status"
      className={cn(
        "flex w-full items-center justify-center text-center text-balance text-muted-foreground",
        !isUnavailable && "flex-1"
      )}
    >
      {isLoading && "Loading this week's asteroids…"}
      {isUnavailable && !isLoading && "Asteroid data isn't available right now"}
    </div>
    {isUnavailable && (
      <Button
        ref={tryAgainRef}
        size="lg"
        className="h-11"
        aria-disabled={isLoading}
        onClick={() => !isLoading && onTryAgain()}
      >
        Try again
      </Button>
    )}
  </div>
);
