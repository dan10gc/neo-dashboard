import { passesInWindow } from "./calculations/passes.ts";
import { trackingWindow } from "./calculations/tracking-window.ts";
import type { Env } from "./env.ts";
import { fetchCloseApproachList } from "./jpl/close-approach-list.ts";
import { saveWeek } from "./saved-week.ts";

/** Gets the week's passes from JPL and saves them */
export async function refreshSavedWeek(env: Env): Promise<void> {
  const now = new Date();
  const window = trackingWindow(now);

  // JPL allows one request at a time
  const listed = await fetchCloseApproachList(window, { onlyPhas: false });
  const phas = await fetchCloseApproachList(window, { onlyPhas: true });

  await saveWeek(env, {
    ...window,
    checkedAt: now.toISOString(),
    passes: passesInWindow(
      listed,
      new Set(phas.map((pha) => pha.designation)),
      window,
    ),
    moon: [],
    sun: [],
  });
}
