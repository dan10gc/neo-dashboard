import { useCallback, useSyncExternalStore } from "react";

/** Tailwind's `lg`, where the dashboard switches to its desktop layout */
export const DESKTOP_QUERY = "(min-width: 64rem)";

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
