import { vi } from "vitest";

import { answerHorizons } from "./fake-horizons.ts";
import phas from "./fixtures/jpl/jpl-cad-2026-12-26-pha.json";
import passes from "./fixtures/jpl/jpl-cad-2026-12-26.json";

export type Row = (string | null)[];
type List = "passes" | "phas";
/** A list, or a path by its `COMMAND`, such as "DES=2026 YP;" */
type Target = List | (string & {});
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

const LISTS_URL = "https://ssd-api.jpl.nasa.gov/cad.api";
const HORIZONS_URL = "https://ssd.jpl.nasa.gov/api/horizons.api";

const isList = (target: Target): target is List =>
  target === "passes" || target === "phas";

function targetOf(url: URL): Target {
  const address = url.origin + url.pathname;
  if (address === LISTS_URL) {
    return url.searchParams.get("pha") === "true" ? "phas" : "passes";
  }
  if (address === HORIZONS_URL) {
    return (url.searchParams.get("COMMAND") ?? "").replaceAll("'", "");
  }
  throw new Error(`Unexpected request to ${url.href}`);
}

/** A reply for a failed request */
export const fail = () => new Response("Bad gateway", { status: 502 });

/**
 * Answers the Worker's requests with JPL's saved responses. Like JPL, it
 * filters by date and by `dist-max`, which is 0.05 AU when it isn't sent.
 */
export function fakeJpl() {
  const requests: Request[] = [];
  const sentAt: number[] = [];
  const targets: Target[] = [];
  const replies = new Map<Target, Reply[]>();
  let extraRows: Row[] = [];
  const changedRows = new Map<string, Row>();
  let active = 0;
  let mostActive = 0;

  const answer = (url: URL, list: List) => {
    const saved = list === "phas" ? phas : passes;
    const limit = Number(url.searchParams.get("dist-max") ?? 0.05);
    const rows: Row[] = [
      ...saved.data.map((row) => changedRows.get(String(row[0])) ?? row),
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
    const target = targetOf(url);
    requests.push(request);
    targets.push(target);
    sentAt.push(Date.now());
    mostActive = Math.max(mostActive, ++active);
    try {
      const reply = replies.get(target)?.shift();
      // Take a moment, so requests sent together would overlap
      await new Promise((resolve) => setTimeout(resolve, 100));
      if (reply) return await reply(init?.signal ?? request.signal);
      return isList(target)
        ? answer(url, target)
        : answerHorizons(url);
    } finally {
      active--;
    }
  });

  return {
    requests,
    /** What each request asked for, in order */
    targets,
    /** The parameters of each request for one target */
    sentFor: (target: Target) =>
      requests
        .map(({ url }) => new URL(url))
        .filter((url) => targetOf(url) === target)
        .map((url) => Object.fromEntries(url.searchParams)),
    /** When each request was sent */
    sentAt,
    get mostActive() {
      return mostActive;
    },
    addPasses(...rows: Row[]) {
      extraRows = rows;
    },
    /** Changes a pass in the list, such as its orbit, from the next request on */
    changePass(designation: string, changes: Record<string, string | null>) {
      changedRows.set(designation, savedRow(designation, changes));
    },
    /** The next replies for one target. After them, it answers normally */
    reply(target: Target, ...next: Reply[]) {
      replies.set(target, [...(replies.get(target) ?? []), ...next]);
    },
    /** Answers everything normally again */
    clearReplies() {
      replies.clear();
    },
  };
}
