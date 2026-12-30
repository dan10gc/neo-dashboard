import { vi } from "vitest";

import phas from "./fixtures/jpl/jpl-cad-2026-12-26-pha.json";
import passes from "./fixtures/jpl/jpl-cad-2026-12-26.json";

export type Row = (string | null)[];
type List = "passes" | "phas";
type Reply = (signal: AbortSignal) => Response | Promise<Response>;

const column = (name: string) => passes.fields.indexOf(name);

/** A saved row with some values replaced, for cases the saved week doesn't have */
export function savedRow(
  designation: string,
  changes: Record<string, string | null> = {},
): Row {
  const row = passes.data.find((r) => r[column("des")] === designation);
  if (!row) throw new Error(`${designation} is not in the saved response`);
  const copy: Row = [...row];
  for (const [name, value] of Object.entries(changes)) {
    copy[column(name)] = value;
  }
  return copy;
}

/** JPL's date limits are TDB, like its times */
const julianDate = (date: string | null) =>
  Date.parse(date?.includes("T") ? `${date}Z` : `${date}`) / 86_400_000 +
  2440587.5;

/**
 * Answers the Worker's requests with JPL's saved responses. Like JPL, it
 * filters by date and by `dist-max`, which is 0.05 AU when it isn't sent.
 */
export function fakeJpl() {
  const requests: Request[] = [];
  const sentAt: number[] = [];
  const replies: Record<List, Reply[]> = { passes: [], phas: [] };
  let extraRows: Row[] = [];
  let active = 0;
  let mostActive = 0;

  const answer = (url: URL, list: List) => {
    const saved = list === "phas" ? phas : passes;
    const limit = Number(url.searchParams.get("dist-max") ?? 0.05);
    const rows: Row[] = [
      ...saved.data,
      ...(list === "passes" ? extraRows : []),
    ];
    const from = julianDate(url.searchParams.get("date-min"));
    const to = julianDate(url.searchParams.get("date-max"));
    const data = rows.filter((row) => {
      const time = Number(row[column("jd")]);
      return Number(row[column("dist")]) <= limit && time >= from && time <= to;
    });
    return Response.json({ ...saved, count: data.length, data });
  };

  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin + url.pathname !== "https://ssd-api.jpl.nasa.gov/cad.api") {
      throw new Error(`Unexpected request to ${request.url}`);
    }
    requests.push(request);
    sentAt.push(Date.now());
    mostActive = Math.max(mostActive, ++active);
    try {
      const list = url.searchParams.get("pha") === "true" ? "phas" : "passes";
      const reply = replies[list].shift();
      // Take a moment, so requests sent together would overlap
      await new Promise((resolve) => setTimeout(resolve, 100));
      return await (reply
        ? reply(init?.signal ?? request.signal)
        : answer(url, list));
    } finally {
      active--;
    }
  });

  return {
    requests,
    /** When each request was sent */
    sentAt,
    get mostActive() {
      return mostActive;
    },
    addPasses(...rows: Row[]) {
      extraRows = rows;
    },
    /** The next replies for one list. After them, it answers normally */
    reply(list: List, ...next: Reply[]) {
      replies[list].push(...next);
    },
  };
}
