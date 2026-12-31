import type { CloseApproaches } from "@neo-monitor/api-contract";

import { findLinkedPass, parseDesignation } from "@/lib/asteroid-link";

import type { OpenPanel } from "./hooks/use-panel";

/** The asteroid's pass, or its checked designation when the week doesn't have it */
export const findOpenAsteroid = (
  panel: OpenPanel | null,
  week: CloseApproaches | undefined
) => {
  if (panel?.name !== "asteroid" || !week) return {};
  const pass = findLinkedPass(week.passes, panel.param);
  return pass
    ? { pass }
    : { missingDesignation: parseDesignation(panel.param) ?? undefined };
};

/** Whether there is something to show. A link can have any text */
export const canShow = (
  panel: OpenPanel,
  week: CloseApproaches | undefined
) => {
  if (panel.name === "about") return true;
  if (panel.name === "passes") return week !== undefined;
  const { pass, missingDesignation } = findOpenAsteroid(panel, week);
  return pass !== undefined || missingDesignation !== undefined;
};
