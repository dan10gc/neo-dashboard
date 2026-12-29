import type { CloseApproaches } from "@neo-monitor/close-approaches";

import type { Env } from "./env.ts";

const KEY = "week";

/** The saved week as JSON text, or `null` if nothing has been saved */
export function readSavedWeek(env: Env): Promise<string | null> {
  return env.SAVED_WEEK.get(KEY);
}

export function saveWeek(env: Env, week: CloseApproaches): Promise<void> {
  return env.SAVED_WEEK.put(KEY, JSON.stringify(week));
}
