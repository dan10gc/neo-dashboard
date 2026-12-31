import { useSyncExternalStore } from "react";

/** `w-110`, the width of the drawer in panel.tsx */
const DRAWER_WIDTH = 440;

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};

/**
 * How far the open panel reaches over the window's right and bottom edges, for the
 * scene to stay clear of. A full-height sheet counts as half, as it leaves nothing
 * to see, and the list and About dim the scene.
 */
export const useCovered = (
  openPanel: "passes" | "about" | "asteroid" | null,
  isWide: boolean
) => {
  const windowHeight = useSyncExternalStore(
    subscribe,
    () => window.innerHeight
  );
  return {
    right: openPanel && isWide ? DRAWER_WIDTH : 0,
    bottom: openPanel === "asteroid" && !isWide ? windowHeight / 2 : 0,
  };
};
