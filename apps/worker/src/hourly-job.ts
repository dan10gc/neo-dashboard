import {
  type CloseApproaches,
  closeApproachesSchema,
} from "@neo-monitor/api-contract";

import { passesInWindow } from "./calculations/passes.ts";
import { trackingWindow } from "./calculations/tracking-window.ts";
import type { JplEnv } from "./env.ts";
import { fetchCloseApproachList } from "./jpl/close-approach-list.ts";
import { saveWeek } from "./saved-week.ts";

/** Gets the week's passes from JPL and saves them */
export async function refreshSavedWeek(env: JplEnv): Promise<void> {
  const now = new Date();
  const window = trackingWindow(now);

  // JPL allows one request at a time
  const listed = await fetchCloseApproachList(window, { onlyPhas: false });
  const phas = await fetchCloseApproachList(window, { onlyPhas: true });

  const week: CloseApproaches = {
    ...window,
    checkedAt: now.toISOString(),
    passes: passesInWindow(
      listed,
      new Set(phas.map((pha) => pha.designation)),
      window,
    ),
    moon: [],
    sun: [],
  };
  // Throws if the week is invalid, so the last saved one stays and the run fails
  closeApproachesSchema.parse(week);
  await saveWeek(env, week);
}
