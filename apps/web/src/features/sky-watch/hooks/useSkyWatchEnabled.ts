import { useFeatureFlagEnabled } from "posthog-js/react";
import { useEffect, useState } from "react";

/** PostHog feature flag key that gates the Sky Watch card and sheet. */
export const SKY_WATCH_FLAG = "sky-watch";

/** How long to wait for the flag before treating it as off */
const FLAG_TIMEOUT_MS = 1_000;

// Kept between visits to the page, so only the first one waits
let waitIsOver = false;

/** For tests, which share one page */
export const resetSkyWatchFlagWait = () => {
  waitIsOver = false;
};

/**
 * Whether Sky Watch should be shown, or undefined while that isn't known yet.
 *
 * Off by default: it only shows when the PostHog flag is on for this user. If
 * the flag takes longer than a second, for example because PostHog is blocked,
 * it stays off until the next visit, so the layout doesn't change once shown.
 *
 * Always on in the dev server. `VITE_FEATURE_SKY_WATCH=true` forces it on
 * elsewhere, and `false` makes the dev server follow the flag too.
 */
export function useSkyWatchEnabled(): boolean | undefined {
  const flagEnabled = useFeatureFlagEnabled(SKY_WATCH_FLAG);
  const isUnknown = flagEnabled === undefined;

  const [assumedOff, setAssumedOff] = useState(isUnknown && waitIsOver);
  useEffect(() => {
    if (!isUnknown) return;
    const timeout = setTimeout(() => {
      waitIsOver = true;
      setAssumedOff(true);
    }, FLAG_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [isUnknown]);

  // Not `DEV`, which is also true in tests
  const isDevServer = import.meta.env.MODE === "development";
  const override: unknown = import.meta.env.VITE_FEATURE_SKY_WATCH;
  if (override === "true" || (isDevServer && override !== "false")) {
    return true;
  }

  return assumedOff ? false : flagEnabled;
}
