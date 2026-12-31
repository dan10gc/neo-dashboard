import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

/** The panels that the header opens */
export type HeaderPanelName = "passes" | "about";

type PanelContent =
  | { name: HeaderPanelName }
  | { name: "asteroid"; designation: string };

export type PanelName = PanelContent["name"];

/** A panel, and the step in the browser's history that it belongs to */
export type OpenPanel = PanelContent & { step: string };

interface PanelState {
  panel: PanelContent;
  /** How many steps Back leads to the page without a panel */
  depth: number;
}

const readState = (state: unknown): PanelState | null => {
  const { panel, depth } = (state ?? {}) as Partial<PanelState>;
  return panel && depth ? { panel, depth } : null;
};

/**
 * Which panel is open. It's kept in the browser's history and not in the URL, so
 * opening one adds a step and Back closes it. An asteroid picked from the list
 * adds another step, so Back returns to the list.
 */
export const usePanel = () => {
  const { key, search, state } = useLocation();
  const navigate = useNavigate();
  const current = readState(state);

  const isLeaving = useRef(false);
  useEffect(() => {
    isLeaving.current = false;
  }, [key]);

  const goBack = (steps: number) => {
    // Going back takes a moment. A second Escape must not go back twice
    if (isLeaving.current) return;
    isLeaving.current = true;
    navigate(-steps);
  };

  const show = (next: PanelState, replace: boolean) =>
    navigate({ search }, { state: next, replace });

  const close = () => {
    if (current) goBack(current.depth);
  };

  const toggle = (name: HeaderPanelName) => {
    if (current?.panel.name === name) return close();
    // The list is still there, one step back
    if (name === "passes" && current?.depth === 2) return goBack(1);
    // One panel replaces another, so Back closes either. Over an asteroid from
    // the list, it returns to the list, as it would have from the asteroid
    show({ panel: { name }, depth: current?.depth ?? 1 }, current !== null);
  };

  /** Opens an asteroid from the list, or from the one before or after it */
  const openAsteroid = (designation: string) => {
    const isFromAsteroid = current?.panel.name === "asteroid";
    const depth = current?.depth ?? 0;
    show(
      {
        panel: { name: "asteroid", designation },
        depth: isFromAsteroid ? depth : depth + 1,
      },
      isFromAsteroid
    );
  };

  const panel: OpenPanel | null = current && { ...current.panel, step: key };
  return { panel, toggle, close, openAsteroid };
};
