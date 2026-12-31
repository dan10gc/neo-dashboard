import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

export type PanelName = "passes" | "about";

const readPanel = (state: unknown): PanelName | null => {
  const panel = (state as { panel?: unknown } | null)?.panel;
  return panel === "passes" || panel === "about" ? panel : null;
};

/**
 * Which panel is open. It's kept in the browser's history and not in the URL, so
 * opening one adds a step and Back closes it.
 */
export const usePanel = () => {
  const { key, search, state } = useLocation();
  const navigate = useNavigate();
  const panel = readPanel(state);

  const isClosing = useRef(false);
  useEffect(() => {
    isClosing.current = false;
  }, [key]);

  const close = () => {
    // Going back takes a moment. A second Escape must not go back twice
    if (!panel || isClosing.current) return;
    isClosing.current = true;
    navigate(-1);
  };

  const toggle = (name: PanelName) => {
    if (name === panel) return close();
    // From one panel to another is still one step, so Back closes either
    navigate({ search }, { state: { panel: name }, replace: panel !== null });
  };

  return { panel, toggle, close };
};
