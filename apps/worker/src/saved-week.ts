import {
  type CloseApproaches,
  closeApproachesSchema,
} from "@neo-monitor/api-contract";
import { z } from "zod";

import type { JplEnv } from "./env.ts";

const KEY = "week";

/** What the hourly job must remember about a saved path */
const pathDetailsSchema = z.object({
  /** The orbit JPL calculated it from. `null` when JPL didn't say */
  orbitId: z.string().nullable(),
  /** The brightest magnitude minus H, so it still applies when H changes */
  brightestMinusH: z.number(),
});

/** One KV value, so the week and the job's own data always match */
const savedWeekSchema = z.object({
  /** What the API returns */
  week: closeApproachesSchema,
  /** Only for the hourly job */
  job: z.object({
    /** The Sun's path. The API has only its directions */
    sun: closeApproachesSchema.shape.moon,
    /** By designation, for each pass that has a path */
    paths: z.record(z.string(), pathDetailsSchema),
  }),
});

export type PathDetails = z.infer<typeof pathDetailsSchema>;
export type SavedWeek = z.infer<typeof savedWeekSchema>;

/** The week for the API, or `null` if nothing has been saved */
export async function readWeek(env: JplEnv): Promise<CloseApproaches | null> {
  const saved = await env.SAVED_WEEK.get<SavedWeek>(KEY, "json");
  return saved && saved.week;
}

/**
 * Everything saved. `null` if there is nothing, or if it can't be used, such as
 * after a change to the schema. The job then fetches everything.
 */
export async function readSavedWeekForJob(
  env: JplEnv,
): Promise<SavedWeek | null> {
  const text = await env.SAVED_WEEK.get(KEY);
  if (text === null) return null;
  try {
    return savedWeekSchema.parse(JSON.parse(text));
  } catch (error) {
    console.error("The saved week can't be used", error);
    return null;
  }
}

/** Throws if the week is invalid, so the last saved one stays */
export async function saveWeek(env: JplEnv, saved: SavedWeek): Promise<void> {
  savedWeekSchema.parse(saved);
  await env.SAVED_WEEK.put(KEY, JSON.stringify(saved));
}
