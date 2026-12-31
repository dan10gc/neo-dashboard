import { exampleWeek } from "@neo-monitor/api-contract/example-week";

import { type Env, usesJpl } from "./env.ts";
import { readWeek } from "./saved-week.ts";

/** Answers `GET /api/close-approaches`. It only reads, and never calls JPL */
export async function closeApproaches(env: Env): Promise<Response> {
  const week = usesJpl(env)
    ? await readWeek(env)
    : exampleWeek(new Date());

  if (!week) {
    return Response.json(
      { error: "No data has been saved yet" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  return Response.json(week, {
    headers: { "Cache-Control": "public, max-age=60" },
  });
}
