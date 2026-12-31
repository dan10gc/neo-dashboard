import { positionAt } from "@neo-monitor/orbit-math";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { horizonsResponse, noMatches } from "./fake-horizons.ts";
import { fakeJpl, savedRow } from "./fake-jpl.ts";
import recorded from "./fixtures/jpl/jpl-horizons-response-2026-YP.json";
import { recordedPoints, recordedWeek } from "./recorded-paths.ts";
import { clearSavedWeek, getWeek, runJob } from "./worker.ts";

const EARLIER = "2026-12-26T16:00:00.000Z";
const SAVED_AT = "2026-12-26T17:00:00.000Z";
const YP = "DES=2026 YP;";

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

async function getPass(designation: string) {
  const { passes } = await getWeek();
  const pass = passes.find((p) => p.designation === designation);
  if (!pass) throw new Error(`${designation} is not in the week`);
  return pass;
}

const fail = () => new Response("Bad gateway", { status: 502 });

describe("paths", () => {
  it("cover the whole week for every pass", async () => {
    await runJob(SAVED_AT);

    const { passes } = await getWeek();
    expect(passes).toHaveLength(34);
    for (const { path, brightestMagnitude } of passes) {
      expect(path?.points[0][0]).toBe(0);
      expect(path?.points.at(-1)?.[0]).toBe(7 * 24 * 60);
      expect(brightestMagnitude).toEqual(expect.any(Number));
    }
  });

  it("follow JPL's positions", async () => {
    await runJob(SAVED_AT);

    const { path } = await getPass("2026 YP");
    // 2026-12-27 10:00 UTC, near the closest point
    const [, x, y, z] = recordedPoints(YP)[34];
    const [px, py, pz] = positionAt(path?.points ?? [], 34 * 60);
    expect(Math.hypot(px - x, py - y, pz - z)).toBeLessThanOrEqual(1);
  });

  it("are uncertain for the 7 passes that JPL can't place precisely", async () => {
    await runJob(SAVED_AT);

    const { passes } = await getWeek();
    const uncertain = passes.filter((pass) => pass.path?.isUncertain);
    // Found in #153
    expect(uncertain.map((pass) => pass.designation).sort()).toEqual([
      "2020 AF2",
      "2020 AM",
      "2021 AM6",
      "2021 PF7",
      "2022 AP1",
      "2023 CS3",
      "2026 YU1",
    ]);
  });

  it("give the uncertainty as 3-sigma", async () => {
    await runJob(SAVED_AT);

    // 14 km in the positions research, where JPL's own values are 1-sigma
    expect((await getPass("5693")).path).toMatchObject({
      maxUncertaintyKm: 14,
      isUncertain: false,
    });
  });

  it("are uncertain when JPL gives no uncertainty", async () => {
    const rows = recordedWeek[YP].rows.map((row) => [
      ...row.slice(0, 7),
      null,
      null,
      null,
    ]);
    jpl.reply(YP, () => horizonsResponse(YP, { rows }));

    await runJob(SAVED_AT);

    expect((await getPass("2026 YP")).path).toMatchObject({
      maxUncertaintyKm: null,
      isUncertain: true,
    });
  });

  it("have no brightest magnitude when JPL gives no H", async () => {
    jpl.addPasses(savedRow("2026 YP", { dist: "0.003", h: null }));

    await runJob(SAVED_AT);

    const { path, brightestMagnitude } = await getPass("2026 YP");
    expect(path).not.toBeNull();
    expect(brightestMagnitude).toBeNull();
  });
});

describe("the Moon and the Sun", () => {
  it("has the Moon's path for the whole week", async () => {
    await runJob(SAVED_AT);

    const { moon } = await getWeek();
    const [, x, y, z] = recordedPoints("301")[100];
    const [mx, my, mz] = positionAt(moon, 100 * 60);
    expect(Math.hypot(mx - x, my - y, mz - z)).toBeLessThanOrEqual(1);
    expect(moon.at(-1)?.[0]).toBe(7 * 24 * 60);
  });

  it("has the Sun's direction at the start of each day and the end of the week", async () => {
    await runJob(SAVED_AT);

    const { sun } = await getWeek();
    expect(sun.map(({ minute }) => minute / 1440)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7,
    ]);
    // 5 days after the solstice, so slightly past straight down the Y axis
    expect(sun[0].direction[0]).toBeCloseTo(0.0668, 3);
    expect(sun[0].direction[1]).toBeCloseTo(-0.9978, 3);
    expect(sun[0].direction[2]).toBeCloseTo(0, 3);
    for (const { direction } of sun) {
      expect(Math.hypot(...direction)).toBeCloseTo(1, 5);
    }
  });
});

describe("requests to Horizons", () => {
  it("ask for Earth-centered ecliptic positions in UTC and km, with uncertainties", async () => {
    await runJob(SAVED_AT);

    expect(jpl.sentFor(YP)).toEqual([
      {
        format: "json",
        COMMAND: "'DES=2026 YP;'",
        EPHEM_TYPE: "'VECTORS'",
        CENTER: "'500@399'",
        REF_PLANE: "'ECLIPTIC'",
        TIME_TYPE: "'UT'",
        OUT_UNITS: "'KM-S'",
        VEC_TABLE: "'2a'",
        VEC_CORR: "'NONE'",
        CSV_FORMAT: "'YES'",
        START_TIME: "'2026-12-26 00:00'",
        STOP_TIME: "'2027-01-02 00:00'",
        STEP_SIZE: "'1h'",
      },
    ]);
  });

  it("name a numbered asteroid with a semicolon, or JPL returns a planet or moon", async () => {
    await runJob(SAVED_AT);

    expect(jpl.targets).toContain("5693;");
  });

  it.each([
    // 1 LD is 0.0025696 AU, and 20,000 km is 0.00013369 AU
    { dist: "0.00257", step: "'1h'" },
    { dist: "0.002569", step: "'5m'" },
    { dist: "0.000134", step: "'5m'" },
    { dist: "0.000133", step: "'1m'" },
  ])("use a step of $step for a pass at $dist AU", async ({ dist, step }) => {
    jpl.addPasses(savedRow("2026 YP", { dist }));

    await runJob(SAVED_AT);

    expect(jpl.sentFor(YP)).toMatchObject([{ STEP_SIZE: step }]);
  });
});

const ypRows = recordedWeek[YP].rows;
const withoutMarkers = () =>
  Response.json({ result: recorded.result.replaceAll(/\$\$[SE]OE/g, "") });

describe("when a path fails", () => {
  it.each([
    ["an error status", fail],
    ["an unknown name", noMatches],
    ["no positions", () => horizonsResponse(YP, { rows: [] })],
    ["no table", withoutMarkers],
    ["no text", () => Response.json({ message: "Unavailable" })],
    ["another asteroid", () => horizonsResponse("DES=2026 YD;")],
    [
      "an asteroid whose name only starts the same",
      () => horizonsResponse(YP, { name: "(2026 YP1)" }),
    ],
    ["only part of the week", () => horizonsResponse(YP, { rows: ypRows.slice(0, 100) })],
    ["a late start", () => horizonsResponse(YP, { rows: ypRows.slice(1) })],
    [
      "points out of order",
      () =>
        horizonsResponse(YP, {
          rows: [ypRows[0], ypRows[2], ypRows[1], ...ypRows.slice(3)],
        }),
    ],
    [
      "a position that isn't a number",
      () =>
        horizonsResponse(YP, {
          rows: ypRows.with(5, [300, Number.NaN, ...ypRows[5].slice(2)]),
        }),
    ],
  ])("counts %s as a failure and tries again", async (_, reply) => {
    jpl.reply(YP, reply);

    await runJob(SAVED_AT);

    expect(jpl.sentFor(YP)).toHaveLength(2);
    expect((await getPass("2026 YP")).path).not.toBeNull();
  });

  it("saves the week with that path empty, never estimated", async () => {
    jpl.reply(YP, noMatches, noMatches, noMatches);

    await runJob(SAVED_AT);

    expect(jpl.sentFor(YP)).toHaveLength(3);
    expect(await getPass("2026 YP")).toMatchObject({
      path: null,
      brightestMagnitude: null,
    });
    const { passes } = await getWeek();
    expect(passes.filter((pass) => pass.path)).toHaveLength(33);
  });

  it("logs which asteroid has no path", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    jpl.reply(YP, fail, fail, fail);

    await runJob(SAVED_AT);

    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("2026 YP"),
      expect.any(Error),
    );
  });

  it.each([
    ["Moon", "301"],
    ["Sun", "10"],
  ])("keeps the last saved week when the %s fails", async (_, command) => {
    await runJob(EARLIER);
    const before = await getWeek();
    jpl.reply(command, fail, fail, fail);

    await expect(runJob(SAVED_AT)).rejects.toThrow("502");

    expect(await getWeek()).toEqual(before);
  });

  it("isn't fooled by an asteroid numbered like the Moon", async () => {
    jpl.reply("301", () => horizonsResponse("301", { name: "301 Bavaria (A890 WA)" }));

    await runJob(SAVED_AT);

    expect(jpl.sentFor("301")).toHaveLength(2);
  });
});
