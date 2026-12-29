import { readdirSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestHarness } from "wrangler";

const PRODUCTION = "https://neomonitor.app";
const WORKERS_DEV = "https://neo-monitor-web.example.workers.dev";

const server = createTestHarness({
  workers: [
    { configPath: "./wrangler.jsonc", vars: { DATA_SOURCE: "saved" } },
  ],
});

beforeAll(async () => {
  await server.listen();
});
afterAll(() => server.close());

const script = readdirSync(new URL("../../web/dist/assets", import.meta.url)).find(
  (file) => file.endsWith(".js"),
);

/** What a browser sends when someone opens an address */
const opened = { headers: { "Sec-Fetch-Mode": "navigate" } };

describe.each([
  ["opened in a browser", opened],
  ["requested by a script or crawler", {}],
])("%s", (_, init) => {
  it.each(["/", "/close-approach-info", "/no-such-page"])(
    "%s returns the page",
    async (path) => {
      const response = await server.fetch(PRODUCTION + path, init);

      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toContain("text/html");
      expect(await response.text()).toContain('<div id="root">');
    },
  );

  it.each(["/api/nope", "/assets/old.js"])(
    "%s returns an uncached 404",
    async (path) => {
      const response = await server.fetch(PRODUCTION + path, init);

      expect(response.status).toBe(404);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.text()).not.toContain("<html");
    },
  );

  it("/api/close-approaches returns the week", async () => {
    const response = await server.fetch(
      `${PRODUCTION}/api/close-approaches`,
      init,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ passes: expect.any(Array) });
  });
});

describe("search engines", () => {
  const paths = [
    "/",
    "/close-approach-info",
    "/robots.txt",
    `/assets/${script}`,
    "/assets/old.js",
    "/api/close-approaches",
  ];

  it.each(paths)("are told not to index %s on workers.dev", async (path) => {
    const response = await server.fetch(WORKERS_DEV + path);
    await response.text();

    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  });

  it.each(paths)("are not told that for %s on neomonitor.app", async (path) => {
    const response = await server.fetch(PRODUCTION + path);
    await response.text();

    expect(response.headers.has("X-Robots-Tag")).toBe(false);
  });
});
