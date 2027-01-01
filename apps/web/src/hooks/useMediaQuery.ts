import { useCallback, useSyncExternalStore } from "react";

/** Tailwind's `lg`, where the table and charts switch to their desktop layout */
export const DESKTOP_QUERY = "(min-width: 64rem)";

/** The `wide` breakpoint in index.css: 1100px, the command center's desktop layout */
export const WIDE_QUERY = "(min-width: 68.75rem)";

/** The `sideways` variant in index.css: the command center on a phone held sideways */
export const SIDEWAYS_QUERY =
  "(height < 500px) and (35rem <= width < 68.75rem)";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Whether a media query matches, updated when the window changes */
export const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query]
  );

  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};
