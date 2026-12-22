import { useFeatureFlagEnabled } from "posthog-js/react";
import { useEffect, useState } from "react";

/** PostHog feature flag key that gates the Sky Watch card and sheet. */
export const SKY_WATCH_FLAG = "sky-watch";

/** How long to wait for the flag before treating it as off */
const FLAG_TIMEOUT_MS = 1_000;

/**
 * Whether Sky Watch should be shown, or undefined while that isn't known yet.
 *
 * Off by default: it only shows when the PostHog flag is on for this user. If
 * the flag takes longer than a second, for example because PostHog is blocked,
 * it counts as off until it arrives.
 *
 * Set `VITE_FEATURE_SKY_WATCH=true` (e.g. in `.env.local`) to force it on
 * locally without touching PostHog.
 */
export function useSkyWatchEnabled(): boolean | undefined {
  const flagEnabled = useFeatureFlagEnabled(SKY_WATCH_FLAG);

  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setTimedOut(true), FLAG_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, []);

  if (import.meta.env.VITE_FEATURE_SKY_WATCH === "true") {
    return true;
  }

  return flagEnabled ?? (timedOut ? false : undefined);
}
