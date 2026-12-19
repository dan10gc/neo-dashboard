import { useFeatureFlagEnabled } from "posthog-js/react";

/** PostHog feature flag key that gates the Sky Watch card and sheet. */
export const SKY_WATCH_FLAG = "sky-watch";

/**
 * Whether Sky Watch should be shown.
 *
 * Off by default: it only shows when the PostHog flag is on for this user.
 * Set `VITE_FEATURE_SKY_WATCH=true` (e.g. in `.env.local`) to force it on
 * locally without touching PostHog.
 */
export function useSkyWatchEnabled(): boolean {
  const flagEnabled = useFeatureFlagEnabled(SKY_WATCH_FLAG);

  if (import.meta.env.VITE_FEATURE_SKY_WATCH === "true") {
    return true;
  }

  // undefined while flags load or if PostHog is blocked: treat as off
  return flagEnabled === true;
}
