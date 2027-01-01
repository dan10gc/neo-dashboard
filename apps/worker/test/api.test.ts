import { env, exports } from "cloudflare:workers";

import type { CloseApproaches } from "@neo-monitor/api-contract";
import exampleWeek from "@neo-monitor/api-contract/saved";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/index.ts";

import { fakeJpl } from "./fake-jpl.ts";
import { API, clearSavedWeek, runJob, savedWeek } from "./worker.ts";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  await clearSavedWeek();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const get = async (url: string) => {
  const response = await exports.default.fetch(url);
  return {
    status: response.status,
    headers: response.headers,
    text: await response.text(),
  };
};

describe("GET /api/close-approaches", () => {
  it("returns 503 when no week has been saved", async () => {
    const { status, headers } = await get(API);

    expect(status).toBe(503);
    expect(headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns the saved week as JSON, cached for a minute at most", async () => {
    fakeJpl();
    await runJob("2026-12-26T17:00:00.000Z");

    const { status, headers } = await get(API);

    expect(status).toBe(200);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Cache-Control")).toBe("public, max-age=60");
  });

  it("still returns a week that has ended, and sends JPL nothing", async () => {
    const jpl = fakeJpl();
    await runJob("2026-12-26T17:00:00.000Z");
    const sentByJob = jpl.requests.length;
    vi.setSystemTime("2027-01-20T00:00:00.000Z");

    const { status, text } = await get(API);

    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ end: "2027-01-01" });
    expect(jpl.requests).toHaveLength(sentByJob);
  });

  // The page tests use this file. If it is out of date, run `npm run update-saved`
  it("returns the saved response that the page tests use", async () => {
    fakeJpl();
    await runJob("2026-12-26T17:00:00.000Z");

    const week: unknown = JSON.parse((await get(API)).text);

    await expect(JSON.stringify(week, null, 2) + "\n").toMatchFileSnapshot(
      "../../../packages/api-contract/saved/close-approaches.json",
    );
  });
});

describe("with saved data instead of JPL", () => {
  it("returns the saved response, moved to the current week", async () => {
    vi.setSystemTime("2027-03-10T08:30:00.000Z");

    const response = await worker.fetch(new Request(API), {
      ...env,
      DATA_SOURCE: "saved",
    });
    const week = await response.json<CloseApproaches>();

    expect(week).toMatchObject({
      start: "2027-03-10",
      end: "2027-03-16",
      checkedAt: "2027-03-10T08:30:00.000Z",
    });
    expect(week.passes).toHaveLength(34);
    // Saved as Dec 27, the second day
    expect(
      week.passes.find((pass) => pass.designation === "2026 YP"),
    ).toMatchObject({ closestAt: "2027-03-11T10:04:07.000Z" });
    expect(exampleWeek.start).toBe("2026-12-26");
  });
});

describe("when the saved week can't be read", () => {
  it("logs the error and returns an uncached JSON 500, not indexed on workers.dev", async () => {
    const error = new Error("KV is down");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(savedWeek, "get").mockRejectedValue(error);

    const response = await worker.fetch(
      new Request(
        "https://neo-monitor.example.workers.dev/api/close-approaches",
      ),
      env,
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Something went wrong" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(log).toHaveBeenCalledWith(error);
  });
});

describe("unknown paths", () => {
  it.each(["/api/nope", "/api/close-approaches/2026", "/assets/old.js"])(
    "returns an uncached 404 for %s",
    async (path) => {
      const { status, headers } = await get(`https://neomonitor.app${path}`);

      expect(status).toBe(404);
      expect(headers.get("Cache-Control")).toBe("no-store");
    },
  );
});

describe("other methods", () => {
  it("returns an uncached 404 for POST", async () => {
    const response = await exports.default.fetch(API, { method: "POST" });
    await response.text();

    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("search engines", () => {
  it.each(["/api/close-approaches", "/api/nope"])(
    "are told not to index %s on workers.dev",
    async (path) => {
      const { headers } = await get(
        `https://neo-monitor.example.workers.dev${path}`,
      );

      expect(headers.get("X-Robots-Tag")).toBe("noindex");
    },
  );

  it("are not told that on neomonitor.app", async () => {
    const { headers } = await get(API);

    expect(headers.has("X-Robots-Tag")).toBe(false);
  });
});
