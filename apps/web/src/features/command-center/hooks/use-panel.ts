import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { ASTEROID_PARAM, toAsteroidParam } from "@/lib/asteroid-link";

/** The panels that the header opens */
export type HeaderPanelName = "passes" | "about";

type PanelContent =
  | { name: HeaderPanelName }
  /** `param` comes from the address, so it can be any text */
  | { name: "asteroid"; param: string };

export type PanelName = PanelContent["name"];

/** A panel, and the step in the browser's history that it belongs to */
export type OpenPanel = PanelContent & { step: string };

/** What a step in the history keeps. An asteroid is in the address instead */
interface StepState {
  panel?: HeaderPanelName;
  /** How many steps this page has added. 0 for a link that was followed here */
  depth: number;
  /** Whether the list is one step back */
  isOverList?: boolean;
}

const readPanel = (search: string, state: StepState): PanelContent | null => {
  if (state.panel) return { name: state.panel };
  const param = new URLSearchParams(search).get(ASTEROID_PARAM);
  return param ? { name: "asteroid", param } : null;
};

const isOpenAlready = (panel: PanelContent | null, designation: string) =>
  panel?.name === "asteroid" &&
  panel.param.toUpperCase() === toAsteroidParam(designation).toUpperCase();

/** Changes the asteroid in the address, and keeps the rest of it */
const withAsteroid = (search: string, designation?: string) => {
  const params = new URLSearchParams(search);
  if (designation) params.set(ASTEROID_PARAM, toAsteroidParam(designation));
  else params.delete(ASTEROID_PARAM);
  return params.toString();
};

/**
 * Which panel is open. It's kept in the browser's history, so opening one adds a
 * step and Back closes it. An asteroid picked from the list adds another step, so
 * Back returns to the list. Only an asteroid is also in the address.
 *
 * @param hasWeek - Without a week, a link's asteroid can't be shown yet
 */
export const usePanel = (hasWeek: boolean) => {
  const { key, search, ...location } = useLocation();
  const navigate = useNavigate();
  const step = (location.state as StepState | null) ?? { depth: 0 };
  const { depth, isOverList } = step;
  const current = readPanel(search, step);

  const show = (
    next: { panel?: HeaderPanelName; designation?: string },
    { replace, ...nextStep }: Omit<StepState, "panel"> & { replace: boolean }
  ) => {
    void navigate(
      { search: withAsteroid(search, next.designation) },
      { state: { panel: next.panel, ...nextStep }, replace }
    );
  };
  const showNothing = () => show({}, { depth: 0, replace: true });

  const pushFromScene = (designation: string) =>
    show({ designation }, { depth: 1, replace: false });

  const isLeaving = useRef(false);
  /** An asteroid from the scene, while the steps before it are being removed */
  const [opening, setOpening] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  useEffect(() => {
    isLeaving.current = false;
    if (opening) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- The browser's history changed, and only its step tells us so
      if (depth > 0) setOpening(null);
      // A link's step has an asteroid too
      else if (current) showNothing();
      else pushFromScene(opening);
      return;
    }
    if (!isClosing) return;
    // The first step can have a panel too, when it came from a link. It stays
    // hidden until it's gone, or it would open for a moment and take the focus.
    // One that hasn't been shown yet still opens with the week
    if (current && depth === 0 && hasWeek) showNothing();
    else setIsClosing(false);
    // Only when the step has changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const goBack = (steps: number) => {
    // Going back takes a moment. A second Escape must not go back twice
    if (isLeaving.current) return;
    isLeaving.current = true;
    void navigate(-steps);
  };

  const close = () => {
    if (!current) return;
    if (depth === 0) return showNothing();
    setIsClosing(true);
    goBack(depth);
  };

  const toggle = (name: HeaderPanelName) => {
    if (current?.name === name) return close();
    if (name === "passes" && isOverList) return goBack(1);
    // One panel replaces another, so Back closes either. Over an asteroid from
    // the list, it returns to the list, as it would have from the asteroid. A
    // link's step stays, or Back would leave the site
    show(
      { panel: name },
      {
        depth: depth || 1,
        isOverList: isOverList || (depth === 0 && current?.name === "passes"),
        replace: depth > 0,
      }
    );
  };

  /** Opens an asteroid from the list, or from the one before or after it */
  const openAsteroid = (designation: string) =>
    current?.name === "asteroid"
      ? show({ designation }, { depth, isOverList, replace: true })
      : show(
          { designation },
          {
            depth: depth + 1,
            isOverList: current?.name === "passes",
            replace: false,
          }
        );

  /**
   * Opens an asteroid from the scene, with nothing behind it, so Back always
   * closes it. What was open goes from the history first
   */
  const openFromScene = (designation: string) => {
    if (isLeaving.current || isOpenAlready(current, designation)) return;
    if (!current) return pushFromScene(designation);
    setOpening(designation);
    if (depth === 0) showNothing();
    else goBack(depth);
  };

  /** Shows the list in place of an asteroid that isn't in the week */
  const replaceWithPasses = () =>
    isOverList
      ? goBack(1)
      : show({ panel: "passes" }, { depth, replace: true });

  // Shown at once, so the panel doesn't close and open again
  const content: PanelContent | null = opening
    ? { name: "asteroid", param: toAsteroidParam(opening) }
    : current;
  const panel: OpenPanel | null =
    content && !isClosing ? { ...content, step: key } : null;
  return {
    panel,
    /** Whether an asteroid is open on the step that the visitor arrived on */
    isLinkedAsteroid: panel?.name === "asteroid" && depth === 0 && !opening,
    toggle,
    close,
    openAsteroid,
    openFromScene,
    replaceWithPasses,
  };
};
