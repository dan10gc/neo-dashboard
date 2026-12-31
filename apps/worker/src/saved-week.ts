import type { CloseApproaches } from "@neo-monitor/api-contract";

import type { JplEnv } from "./env.ts";

const KEY = "week";

/** The saved week as JSON text, or `null` if nothing has been saved */
export function readSavedWeek(env: JplEnv): Promise<string | null> {
  return env.SAVED_WEEK.get(KEY);
}

export function saveWeek(env: JplEnv, week: CloseApproaches): Promise<void> {
  return env.SAVED_WEEK.put(KEY, JSON.stringify(week));
}
