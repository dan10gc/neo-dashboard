import { useMemo, useSyncExternalStore } from "react";

import type { Covered } from "../scene/build-frame";

import type { PanelName } from "./use-panel";

/** The drawer's width in panel.tsx, `w-110`. In rem, as it grows with the font */
const DRAWER_REM = 27.5;
/** The sheet's `HALF_HEIGHT` in panel.tsx */
const SHEET_SHARE = 0.5;

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};

/**
 * How far the open panel reaches in from the window's right and bottom edges, for
 * the scene to stay clear of. The sheets of the list and About count as nothing, as
 * they dim the scene. An asteroid's counts as half height, even when it's pulled up.
 */
export const useCovered = (
  openPanel: PanelName | null,
  isWide: boolean
): Covered => {
  const windowHeight = useSyncExternalStore(
    subscribe,
    () => window.innerHeight
  );
  return useMemo(() => {
    const fontSize = parseFloat(
      getComputedStyle(document.documentElement).fontSize
    );
    return {
      right: openPanel && isWide ? DRAWER_REM * fontSize : 0,
      bottom:
        openPanel === "asteroid" && !isWide ? windowHeight * SHEET_SHARE : 0,
    };
  }, [openPanel, isWide, windowHeight]);
};
