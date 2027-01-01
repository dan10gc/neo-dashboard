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
export type OpenPanel = PanelContent & {
  /** True scale has the same one as the asteroid that it's for */
  step: string;
  /** Only an asteroid can be. Its path can still be missing */
  isTrueScale?: boolean;
};

/** What a step in the history keeps. An asteroid is in the address instead */
interface StepState {
  panel?: HeaderPanelName;
  /** How many steps this page has added. 0 for a link that was followed here */
  depth: number;
  /** How many steps back the list is, when it's open below this */
  stepsToList?: number;
  /** For an asteroid at true scale, the step below with the compressed view */
  trueScaleOf?: string;
}

/** What to show once true scale has gone from the history */
type AfterTrueScale = { designation: string } | { panel: HeaderPanelName };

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
 * Back returns to the list. True scale adds one too, so Back returns to the
 * compressed view. Only an asteroid is also in the address.
 *
 * @param hasWeek - Without a week, a link's asteroid can't be shown yet
 */
export const usePanel = (hasWeek: boolean) => {
  const { key, search, ...location } = useLocation();
  const navigate = useNavigate();
  const step = (location.state as StepState | null) ?? { depth: 0 };
  const { depth, stepsToList, trueScaleOf } = step;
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
  const goBack = (steps: number) => {
    // Going back takes a moment. A second Escape must not go back twice
    if (isLeaving.current) return;
    isLeaving.current = true;
    void navigate(-steps);
  };

  /** An asteroid from the scene, while the steps before it are being removed */
  const [opening, setOpening] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const afterTrueScale = useRef<AfterTrueScale | null>(null);
  const leaveTrueScale = (next: AfterTrueScale) => {
    if (isLeaving.current) return;
    afterTrueScale.current = next;
    goBack(1);
  };

  const close = () => {
    if (!current) return;
    if (depth === 0) return showNothing();
    setIsClosing(true);
    afterTrueScale.current = null;
    goBack(depth);
  };

  const toggle = (name: HeaderPanelName) => {
    if (current?.name === name) return close();
    if (name === "passes" && stepsToList) return goBack(stepsToList);
    if (trueScaleOf) return leaveTrueScale({ panel: name });
    // One panel replaces another, so Back closes either. Over an asteroid from
    // the list, it returns to the list, as it would have from the asteroid. A
    // link's step stays, or Back would leave the site
    show(
      { panel: name },
      {
        depth: depth || 1,
        stepsToList:
          stepsToList ||
          (depth === 0 && current?.name === "passes" ? 1 : undefined),
        replace: depth > 0,
      }
    );
  };

  // After Forward, the step below true scale can have what comes next already,
  // something else, or nothing
  const showAfterTrueScale = (next: AfterTrueScale) => {
    if ("panel" in next) {
      if (current?.name !== next.panel) toggle(next.panel);
    } else if (!isOpenAlready(current, next.designation)) {
      show(next, { depth, stepsToList, replace: true });
    }
  };

  const continueOpening = (designation: string) => {
    if (depth > 0) setOpening(null);
    // A link's step has an asteroid too
    else if (current) showNothing();
    else pushFromScene(designation);
  };

  const continueClosing = () => {
    // The first step can have a panel too, when it came from a link. It stays
    // hidden until it's gone, or it would open for a moment and take the focus.
    // One that hasn't been shown yet still opens with the week
    if (current && depth === 0 && hasWeek) showNothing();
    // Another step back was still on its way when it was closed
    else if (current && depth > 0) goBack(depth);
    else setIsClosing(false);
  };

  useEffect(() => {
    isLeaving.current = false;
    const next = afterTrueScale.current;
    afterTrueScale.current = null;
    if (next) showAfterTrueScale(next);
    else if (opening) continueOpening(opening);
    else if (isClosing) continueClosing();
    // Only when the step has changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  /** Opens an asteroid from the list, or from the one before or after it */
  const openAsteroid = (designation: string) => {
    if (trueScaleOf) {
      // Always in the compressed view, and without a second step for it
      leaveTrueScale({ designation });
    } else if (current?.name === "asteroid") {
      show({ designation }, { depth, stepsToList, replace: true });
    } else {
      show(
        { designation },
        {
          depth: depth + 1,
          stepsToList: current?.name === "passes" ? 1 : undefined,
          replace: false,
        }
      );
    }
  };

  /** Shows the open asteroid at true scale */
  const openTrueScale = () => {
    if (current?.name !== "asteroid" || trueScaleOf || isLeaving.current) return;
    const state: StepState = {
      depth: depth + 1,
      stepsToList: stepsToList && stepsToList + 1,
      trueScaleOf: key,
    };
    void navigate({ search }, { state });
  };
  const closeTrueScale = () => {
    if (trueScaleOf && current?.name === "asteroid") {
      leaveTrueScale({ designation: current.param });
    }
  };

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
    stepsToList
      ? goBack(stepsToList)
      : show({ panel: "passes" }, { depth, replace: true });

  // Shown at once, so the panel doesn't close and open again
  const content: PanelContent | null = opening
    ? { name: "asteroid", param: toAsteroidParam(opening) }
    : current;
  const panel: OpenPanel | null =
    content && !isClosing
      ? {
          ...content,
          step: trueScaleOf ?? key,
          isTrueScale: trueScaleOf !== undefined && !opening,
        }
      : null;
  return {
    panel,
    /** Whether an asteroid is open on the step that the visitor arrived on */
    isLinkedAsteroid: panel?.name === "asteroid" && depth === 0 && !opening,
    toggle,
    close,
    openAsteroid,
    openFromScene,
    openTrueScale,
    closeTrueScale,
    replaceWithPasses,
  };
};
