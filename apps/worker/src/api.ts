import type { Env } from "./env.ts";
import { exampleWeek } from "./example-week.ts";
import { readSavedWeek } from "./saved-week.ts";

/** Answers `GET /api/close-approaches`. It only reads, and never calls JPL */
export async function closeApproaches(env: Env): Promise<Response> {
  const week =
    env.DATA_SOURCE === "jpl"
      ? await readSavedWeek(env)
      : JSON.stringify(exampleWeek(new Date()));

  if (week === null) {
    return Response.json(
      { error: "No data has been saved yet" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return new Response(week, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=60",
    },
  });
}
