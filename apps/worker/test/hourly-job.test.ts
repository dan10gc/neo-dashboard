import { env } from "cloudflare:workers";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakeJpl, savedRow } from "./fake-jpl.ts";
import phaList from "./fixtures/jpl/jpl-cad-2026-12-26-pha.json";
import passList from "./fixtures/jpl/jpl-cad-2026-12-26.json";
import { clearSavedWeek, getWeek, runJob } from "./worker.ts";

const SAVED_AT = "2026-12-26T17:00:00.000Z";

let jpl: ReturnType<typeof fakeJpl>;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  jpl = fakeJpl();
  await clearSavedWeek();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const getPass = async (designation: string) =>
  (await getWeek()).passes.find((pass) => pass.designation === designation);

const designations = async () =>
  (await getWeek()).passes.map((pass) => pass.designation);

describe("the week", () => {
  it("covers 7 UTC days starting today, with the time JPL was checked", async () => {
    await runJob(SAVED_AT);

    expect(await getWeek()).toMatchObject({
      start: "2026-12-26",
      end: "2027-01-01",
      checkedAt: SAVED_AT,
    });
  });

  it("has every pass within 0.2 AU, in order of closest time", async () => {
    await runJob(SAVED_AT);

    const { passes } = await getWeek();
    expect(passes).toHaveLength(34);
    expect(passes[0].designation).toBe("2026 YR1");
    expect(passes.at(-1)?.designation).toBe("2008 BX2");
    const times = passes.map((pass) => pass.closestAt);
    expect(times).toEqual([...times].sort());
  });
});

describe("each pass", () => {
  it("has JPL's facts, with the closest time in UTC", async () => {
    await runJob(SAVED_AT);

    // JPL lists 10:05 TDB, which is 69 seconds ahead of UTC
    expect(await getPass("2026 YP")).toEqual({
      designation: "2026 YP",
      fullName: "2026 YP",
      isPha: false,
      closestAt: "2026-12-27T10:04:07.000Z",
      closestAtSigma: "00:08",
      missDistanceAu: {
        best: 0.00363128811550881,
        min: 0.00361581306187975,
        max: 0.00364673831420084,
      },
      speedKmPerSecond: 2.32212392172884,
      h: 29.404,
      brightestMagnitude: expect.any(Number),
      size: { kind: "estimated", minMeters: 3.5, maxMeters: 7.8 },
      path: expect.any(Object),
    });
  });

  it("keeps the number and name of a numbered asteroid", async () => {
    await runJob(SAVED_AT);

    const { passes } = await getWeek();
    expect(passes).toContainEqual(
      expect.objectContaining({
        designation: "393569",
        fullName: "393569 (2003 JC13)",
        size: { kind: "measured", meters: 551 },
      }),
    );
  });

  it("is a PHA only when JPL's PHA list has it", async () => {
    await runJob(SAVED_AT);

    const { passes } = await getWeek();
    const phas = passes.filter((pass) => pass.isPha);
    expect(phas.map((pass) => pass.designation)).toEqual(["2026 VX3", "5693"]);
  });

  it("has no size or H when JPL gives neither", async () => {
    jpl.addPasses(
      savedRow("2026 YP", { des: "2026 ZZ1", h: null, diameter: null }),
    );

    await runJob(SAVED_AT);

    expect((await getWeek()).passes).toContainEqual(
      expect.objectContaining({ designation: "2026 ZZ1", h: null, size: null }),
    );
  });
});

describe("near midnight", () => {
  // JPL's times are 69 seconds ahead, so 00:00:30 on its clock is the day before
  it("puts a pass on its UTC day", async () => {
    jpl.addPasses(
      savedRow("2026 YP", { des: "2026 ZZ1", jd: "2461401.500347222" }),
    );

    await runJob(SAVED_AT);

    expect((await getWeek()).passes).toContainEqual(
      expect.objectContaining({
        designation: "2026 ZZ1",
        closestAt: "2026-12-26T23:59:21.000Z",
      }),
    );
  });

  it("leaves out a pass that JPL lists on the first day but is the day before in UTC", async () => {
    jpl.addPasses(
      savedRow("2026 YP", { des: "2026 ZZ1", jd: "2461400.500347222" }),
    );

    await runJob(SAVED_AT);

    expect(await designations()).not.toContain("2026 ZZ1");
  });

  it("includes a pass that JPL lists after the last day but is on it in UTC", async () => {
    jpl.addPasses(
      savedRow("2026 YP", { des: "2026 ZZ1", jd: "2461407.500347222" }),
    );

    await runJob(SAVED_AT);

    expect((await getWeek()).passes.at(-1)).toMatchObject({
      designation: "2026 ZZ1",
      closestAt: "2027-01-01T23:59:21.000Z",
    });
  });
});

describe("an asteroid with two passes in the week", () => {
  it.each([
    { closer: "first", dist: "0.001", expected: 0.001 },
    { closer: "second", dist: "0.009", expected: 0.00363128811550881 },
  ])("appears once, with its $closer pass when that is closer", async ({ dist, expected }) => {
    // The saved pass is on Dec 27 at 0.0036 AU
    jpl.addPasses(savedRow("2026 YP", { jd: "2461401.000000000", dist }));

    await runJob(SAVED_AT);

    const matches = (await getWeek()).passes.filter(
      (pass) => pass.designation === "2026 YP",
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].missDistanceAu.best).toBe(expected);
  });
});

describe("requests to JPL", () => {
  it("ask for two lists of asteroids, the Moon, the Sun and each path, one at a time", async () => {
    await runJob(SAVED_AT);

    expect(jpl.targets.slice(0, 4)).toEqual(["passes", "phas", "301", "10"]);
    expect(jpl.targets).toHaveLength(4 + 34);
    expect(new Set(jpl.targets).size).toBe(4 + 34);
    expect(jpl.sentFor("passes")).toMatchObject([{ kind: "a" }]);
    expect(jpl.sentFor("phas")).toMatchObject([{ kind: "a" }]);
    expect(jpl.mostActive).toBe(1);
  });

  it("says who is asking and how to reach us", async () => {
    await runJob(SAVED_AT);

    expect(jpl.requests).toHaveLength(38);
    for (const { headers } of jpl.requests) {
      expect(headers.get("User-Agent")).toBe(
        "NEOMonitor/1.0 (+https://github.com/dan10gc/neo-dashboard)",
      );
    }
  });

  it("are never sent when the Worker uses saved data", async () => {
    await runJob(SAVED_AT, { ...env, DATA_SOURCE: "saved" });

    expect(jpl.requests).toHaveLength(0);
  });

  it("wait for a PHA list that takes 20 seconds", async () => {
    jpl.reply("phas", async () => {
      await new Promise((resolve) => setTimeout(resolve, 20_000));
      return Response.json(phaList);
    });

    await runJob(SAVED_AT);

    expect(jpl.sentFor("phas")).toHaveLength(1);
    expect((await getWeek()).passes.filter((pass) => pass.isPha)).toHaveLength(2);
  });
});

const EARLIER = "2026-12-26T16:00:00.000Z";

const fail = () => new Response("Bad gateway", { status: 502 });
const list = (changes: object) => () =>
  Response.json({ ...passList, ...changes });

/** Never answers. Like fetch, it rejects when the request is cancelled */
const hang = (signal: AbortSignal) =>
  new Promise<Response>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });

describe("when a request fails", () => {
  it("retries twice, waiting longer each time", async () => {
    jpl.reply("passes", fail, fail);

    await runJob(SAVED_AT);

    const [first, second, third] = jpl.sentAt;
    expect(second - first).toBeGreaterThanOrEqual(1_000);
    expect(third - second).toBeGreaterThan(second - first);
    expect(jpl.mostActive).toBe(1);
    expect((await getWeek()).passes).toHaveLength(34);
  });

  it("stops after the second retry", async () => {
    jpl.reply("passes", fail, fail, fail);

    await expect(runJob(SAVED_AT)).rejects.toThrow("502");

    expect(jpl.requests).toHaveLength(3);
  });

  it.each(["passes", "phas"] as const)(
    "keeps the last saved week, dates and check time when the list of %s fails",
    async (name) => {
      await runJob(EARLIER);
      const before = await getWeek();
      jpl.reply(name, fail, fail, fail);

      // The next UTC day, so a new week would have other dates
      await expect(runJob("2026-12-27T00:00:00.000Z")).rejects.toThrow();

      expect(await getWeek()).toEqual(before);
      expect(before).toMatchObject({ start: "2026-12-26", checkedAt: EARLIER });
    },
  );

  it.each<[string, (signal: AbortSignal) => Response | Promise<Response>]>([
    ["an error status", fail],
    ["no answer", hang],
    ["a dropped connection", () => Promise.reject(new Error("Lost"))],
    ["a page instead of JSON", () => new Response("<html>")],
    ["an error message", () => Response.json({ message: "Invalid query" })],
    ["no passes", () => Response.json({ signature: passList.signature, count: 0 })],
    ["a missing column", list({ fields: passList.fields.with(4, "distance") })],
    ["fewer rows than it counted", list({ data: passList.data.slice(1) })],
    [
      "a distance that isn't a number",
      list({ count: 1, data: [savedRow("2026 YP", { dist: "near" })] }),
    ],
    [
      "a missing distance",
      list({ count: 1, data: [savedRow("2026 YP", { dist: null })] }),
    ],
    [
      "a missing designation",
      list({ count: 1, data: [savedRow("2026 YP", { des: null })] }),
    ],
  ])("counts %s as a failure and tries again", async (_, reply) => {
    jpl.reply("passes", reply);

    await runJob(SAVED_AT);

    expect(jpl.sentFor("passes")).toHaveLength(2);
    expect((await getWeek()).passes).toHaveLength(34);
  });
});

describe("when the finished week isn't valid", () => {
  it("keeps the last saved week and fails the run", async () => {
    await runJob(EARLIER);
    const before = await getWeek();
    // Each value is a number, so the list itself is read without a problem
    jpl.addPasses(savedRow("2026 YP", { des: "2026 ZZ1", v_rel: "-2.3" }));

    await expect(runJob(SAVED_AT)).rejects.toThrow("speedKmPerSecond");

    expect(await getWeek()).toEqual(before);
  });
});

describe("the PHA list", () => {
  const { signature, fields } = passList;

  // No empty list has been saved from JPL, so both likely forms must work
  it.each([
    ["with", { signature, count: 0, fields, data: [] }],
    ["without", { signature, count: 0 }],
  ])("can be empty, %s its columns", async (_, body) => {
    jpl.reply("phas", () => Response.json(body));

    await runJob(SAVED_AT);

    expect(jpl.sentFor("phas")).toHaveLength(1);
    const { passes } = await getWeek();
    expect(passes).toHaveLength(34);
    expect(passes.some((pass) => pass.isPha)).toBe(false);
  });

  // Read as empty, these would clear every PHA flag
  it.each([
    ["rows despite a count of 0", { ...phaList, count: 0 }],
    ["a blank count", { signature, count: "" }],
    ["no count", { signature }],
  ])("isn't taken as empty when it has %s", async (_, body) => {
    jpl.reply("phas", () => Response.json(body));

    await runJob(SAVED_AT);

    expect(jpl.sentFor("phas")).toHaveLength(2);
    const { passes } = await getWeek();
    expect(passes.filter((pass) => pass.isPha)).toHaveLength(2);
  });
});
