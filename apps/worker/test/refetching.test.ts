import {
  type MockInstance,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { horizonsResponse } from "./fake-horizons.ts";
import { fail, fakeJpl } from "./fake-jpl.ts";
import phaList from "./fixtures/jpl/jpl-cad-2026-12-26-pha.json";
import passList from "./fixtures/jpl/jpl-cad-2026-12-26.json";
import { commandFor, recordedWeek } from "./recorded-paths.ts";
import {
  clearSavedWeek,
  getPass,
  getWeek,
  runJob,
  savedWeek,
} from "./worker.ts";

const FIRST_RUN = "2026-12-26T16:00:00.000Z";
const NEXT_RUN = "2026-12-26T17:00:00.000Z";
const THIRD_RUN = "2026-12-26T18:00:00.000Z";
const FOURTH_RUN = "2026-12-26T19:00:00.000Z";
const NEXT_DAY = "2026-12-27T00:00:00.000Z";
const YP = "DES=2026 YP;";

let jpl: ReturnType<typeof fakeJpl>;
let log: MockInstance<typeof console.error>;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  jpl = fakeJpl();
  await clearSavedWeek();
});

afterEach(() => {
  expect(jpl.mostActive).toBeLessThanOrEqual(1);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Runs the job and returns what it asked JPL for, in order */
async function targetsOfRun(at: string) {
  const before = jpl.targets.length;
  await runJob(at);
  return jpl.targets.slice(before);
}

describe("an hour later", () => {
  it("fetches only the two lists when nothing changed, and updates the check time", async () => {
    await runJob(FIRST_RUN);
    const before = await getWeek();

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas"]);

    expect(await getWeek()).toEqual({ ...before, checkedAt: NEXT_RUN });
  });
});

const failed = [fail, fail, fail];
const withOrbit = (orbit: string | null) => () =>
  horizonsResponse(YP, { orbit });

/** Another path than the recorded one, to tell the two apart */
const movedPath = (orbit: string) => () =>
  horizonsResponse(YP, {
    orbit,
    rows: recordedWeek[YP].rows.map(([minute, x, ...rest]) => [
      minute,
      Number(x) + 1_000,
      ...rest,
    ]),
  });

describe("a path is fetched", () => {
  it("when the asteroid is new", async () => {
    // Just outside the list's limit
    jpl.changePass("2026 YP", { dist: "0.21" });
    await runJob(FIRST_RUN);
    jpl.changePass("2026 YP", {});

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);

    // As if it had been there from the first run
    const later = await getPass("2026 YP");
    await clearSavedWeek();
    await runJob(FIRST_RUN);
    expect(later).toEqual(await getPass("2026 YP"));
  });

  it("when its orbit changed", async () => {
    await runJob(FIRST_RUN);
    const before = await getPass("2026 YP");
    jpl.changePass("2026 YP", { orbit_id: "4" });
    jpl.reply(YP, movedPath("4"));

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);

    const { path } = await getPass("2026 YP");
    expect(path?.points[0][1]).toBeCloseTo(
      Number(before.path?.points[0][1]) + 1_000,
      0,
    );
    expect(await targetsOfRun(THIRD_RUN)).toEqual(["passes", "phas"]);
  });

  it("when it is missing after a failure", async () => {
    jpl.reply(YP, ...failed);
    await runJob(FIRST_RUN);
    expect((await getPass("2026 YP")).path).toBeNull();

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);

    expect((await getPass("2026 YP")).path).not.toBeNull();
  });

  it("every hour while Horizons still uses an older orbit than the list", async () => {
    await runJob(FIRST_RUN);
    jpl.changePass("2026 YP", { orbit_id: "4" });
    jpl.reply(YP, withOrbit("3"), withOrbit("4"));

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);
    expect(await targetsOfRun(THIRD_RUN)).toEqual(["passes", "phas", YP]);
    expect(await targetsOfRun(FOURTH_RUN)).toEqual(["passes", "phas"]);
  });

  it("again when Horizons doesn't say which orbit it used", async () => {
    jpl.reply(YP, withOrbit(null));
    await runJob(FIRST_RUN);
    expect((await getPass("2026 YP")).path).not.toBeNull();

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);
  });

  it.each([null, ""])("again when the list's orbit is %j", async (orbit) => {
    jpl.changePass("2026 YP", { orbit_id: orbit });
    await runJob(FIRST_RUN);

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas", YP]);
  });
});

describe("a list without orbits", () => {
  it("still gives the week, with every path", async () => {
    const fields = passList.fields.with(1, "renamed");
    const dist = passList.fields.indexOf("dist");
    const data = passList.data.filter((row) => Number(row[dist]) <= 0.2);
    jpl.reply("passes", () =>
      Response.json({ ...passList, count: data.length, fields, data }),
    );

    await runJob(FIRST_RUN);

    expect(jpl.sentFor("passes")).toHaveLength(1);
    const { passes } = await getWeek();
    expect(passes).toHaveLength(34);
    expect(passes.every((pass) => pass.path)).toBe(true);
  });
});

describe("the first run after 00:00 UTC", () => {
  it("fetches every path, the Moon and the Sun for the new week", async () => {
    await runJob("2026-12-26T23:00:00.000Z");

    const targets = await targetsOfRun(NEXT_DAY);

    const { start, passes, moon, sun } = await getWeek();
    expect(start).toBe("2026-12-27");
    expect([...targets].sort()).toEqual(
      [
        "passes",
        "phas",
        "301",
        "10",
        ...passes.map((pass) => commandFor(pass.designation)),
      ].sort(),
    );
    expect(passes.every((pass) => pass.path)).toBe(true);
    expect(jpl.sentFor("301").at(-1)).toMatchObject({
      START_TIME: "'2026-12-27 00:00'",
    });
    expect(moon.at(-1)?.[0]).toBe(7 * 24 * 60);
    expect(sun).toHaveLength(8);
    expect(jpl.mostActive).toBe(1);
  });

  it("doesn't keep a path of the week before when the new one fails", async () => {
    await runJob("2026-12-26T23:00:00.000Z");
    jpl.reply(YP, ...failed);

    await runJob(NEXT_DAY);

    expect(await getPass("2026 YP")).toMatchObject({
      path: null,
      brightestMagnitude: null,
    });
  });
});

describe("when only the orbit changed and the new path fails", () => {
  it("shows the new facts with the previous path, and tries again next hour", async () => {
    await runJob(FIRST_RUN);
    const before = await getPass("2026 YP");
    jpl.changePass("2026 YP", { orbit_id: "4", dist: "0.004" });
    jpl.reply(YP, ...failed, movedPath("4"));

    await runJob(NEXT_RUN);

    const kept = await getPass("2026 YP");
    expect(kept.missDistanceAu.best).toBe(0.004);
    expect(kept.path).toEqual(before.path);
    expect(kept.brightestMagnitude).toBe(before.brightestMagnitude);
    expect((await getWeek()).checkedAt).toBe(NEXT_RUN);

    expect(await targetsOfRun(THIRD_RUN)).toEqual(["passes", "phas", YP]);
    expect((await getPass("2026 YP")).path).not.toEqual(before.path);
  });
});

describe("when H changes but the orbit doesn't", () => {
  it("changes the brightness by the same amount, without fetching the path", async () => {
    await runJob(FIRST_RUN);
    const before = await getPass("2026 YP");
    jpl.changePass("2026 YP", { h: "28.404" }); // It was 29.404

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas"]);

    const { h, brightestMagnitude } = await getPass("2026 YP");
    expect(h).toBe(28.404);
    expect(brightestMagnitude).toBeCloseTo(
      Number(before.brightestMagnitude) - 1,
      2,
    );
  });

  it("gives the brightness when JPL had no H before", async () => {
    jpl.changePass("2026 YP", { h: null });
    await runJob(FIRST_RUN);
    expect((await getPass("2026 YP")).brightestMagnitude).toBeNull();
    jpl.changePass("2026 YP", {});

    expect(await targetsOfRun(NEXT_RUN)).toEqual(["passes", "phas"]);

    expect((await getPass("2026 YP")).brightestMagnitude).toEqual(
      expect.any(Number),
    );
  });
});

describe("the order of paths", () => {
  it("is missing ones first, then changed orbits, each from the closest", async () => {
    jpl.reply("DES=2026 YD;", ...failed); // 0.03 AU
    jpl.reply("DES=2026 XO9;", ...failed); // 0.02 AU
    await runJob(FIRST_RUN);
    jpl.changePass("2026 WE1", { orbit_id: "99" }); // 0.05 AU
    jpl.changePass("2026 YP", { orbit_id: "99" }); // 0.004 AU

    expect(await targetsOfRun(NEXT_RUN)).toEqual([
      "passes",
      "phas",
      "DES=2026 XO9;",
      "DES=2026 YD;",
      YP,
      "DES=2026 WE1;",
    ]);
  });
});

/** Never answers. Like fetch, it rejects when the request is cancelled */
const hang = (signal: AbortSignal) =>
  new Promise<Response>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason as Error));
  });

/** Answers after 59 seconds, just before the request would be given up */
const slowly = (answer: () => Response) => async (signal: AbortSignal) => {
  await Promise.race([
    hang(signal),
    new Promise((resolve) => setTimeout(resolve, 59_000)),
  ]);
  return answer();
};

const minutesSince = (start: string) =>
  (Date.now() - Date.parse(start)) / 60_000;

describe("the time limit", () => {
  const allPaths = Object.keys(recordedWeek).filter((c) => c.endsWith(";"));
  const allExceptYp = allPaths.filter((command) => command !== YP);

  it.each([
    ["a request", hang],
    ["the wait before a retry", fail],
  ])("ends the job after 10 minutes, during %s", async (_, reply) => {
    for (const command of allExceptYp) {
      jpl.reply(command, reply, reply, reply);
    }

    await runJob(FIRST_RUN);

    expect(minutesSince(FIRST_RUN)).toBeGreaterThan(9.9);
    expect(minutesSince(FIRST_RUN)).toBeLessThan(10.1);
    expect(jpl.mostActive).toBe(1);
    const { passes, checkedAt } = await getWeek();
    expect(checkedAt).toBe(FIRST_RUN);
    expect(passes).toHaveLength(34);
    expect(
      passes.filter((pass) => pass.path).map((pass) => pass.designation),
    ).toEqual(["2026 YP"]);
  });

  it("logs the paths it didn't get to", async () => {
    for (const command of allExceptYp) jpl.reply(command, hang, hang, hang);

    await runJob(FIRST_RUN);

    // The farthest pass, so the last one in line
    expect(log).toHaveBeenLastCalledWith(
      expect.stringMatching(/Time limit.*2023 CS3$/),
    );
  });

  it("leaves the paths it didn't get to for the next run", async () => {
    for (const command of allExceptYp) jpl.reply(command, hang, hang, hang);
    await runJob(FIRST_RUN);
    jpl.clearReplies();

    const targets = await targetsOfRun(NEXT_RUN);

    expect(targets).toHaveLength(2 + 33);
    expect((await getWeek()).passes.every((pass) => pass.path)).toBe(true);
  });

  it("keeps the previous path of a changed orbit", async () => {
    await runJob(FIRST_RUN);
    const before = await getWeek();
    for (const name of ["2026 YP", "2026 XO9", "2026 YD", "2026 WE1"]) {
      jpl.changePass(name, { orbit_id: "99" });
      jpl.reply(commandFor(name), hang, hang, hang);
    }

    const targets = await targetsOfRun(NEXT_RUN);

    expect(targets).not.toContain("DES=2026 WE1;");
    expect(await getWeek()).toEqual({ ...before, checkedAt: NEXT_RUN });
  });

  it("keeps the last saved week when the Moon isn't finished", async () => {
    await runJob(FIRST_RUN);
    const before = await getWeek();
    // 3 min 24 s for each of the three, so the Moon would end at 10:12
    jpl.reply("passes", hang, hang, slowly(() => Response.json(passList)));
    jpl.reply("phas", hang, hang, slowly(() => Response.json(phaList)));
    jpl.reply("301", hang, hang, slowly(() => horizonsResponse("301")));

    await expect(runJob(NEXT_DAY)).rejects.toThrow("time limit");

    expect(minutesSince(NEXT_DAY)).toBeLessThan(10.1);
    expect(jpl.targets.at(-1)).toBe("301");
    expect(await getWeek()).toEqual(before);
  });
});

describe("saved data that can't be read", () => {
  it.each([
    ["isn't JSON", () => "{"],
    ["has another shape", () => "{}"],
    [
      "has an invalid week",
      (saved: string) => saved.replace('"isPha":false', '"isPha":"no"'),
    ],
    [
      "has no data for the job",
      (saved: string) => JSON.stringify({ ...JSON.parse(saved), job: {} }),
    ],
  ])("counts as no saved week when it %s", async (_, damage) => {
    await runJob(FIRST_RUN);
    const [{ name }] = (await savedWeek.list()).keys;
    await savedWeek.put(name, damage(String(await savedWeek.get(name))));

    expect(await targetsOfRun(NEXT_RUN)).toHaveLength(4 + 34);

    expect((await getWeek()).checkedAt).toBe(NEXT_RUN);
  });

  it("keeps the saved week when KV itself fails", async () => {
    await runJob(FIRST_RUN);
    const before = await getWeek();
    vi.spyOn(savedWeek, "get").mockRejectedValueOnce(new Error("KV is down"));

    await expect(runJob(NEXT_RUN)).rejects.toThrow("KV is down");

    expect(await getWeek()).toEqual(before);
  });
});
