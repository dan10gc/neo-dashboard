import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "istanbul",
      reporter: ["text", "lcov"],
      include: ["src/**/*.ts"],
      thresholds: { "src/calculations/**": { 100: true } },
    },
    projects: [
      {
        plugins: [
          cloudflareTest({
            config: true,
            remoteBindings: false,
            miniflare: {
              // Tests run without --mode production, which would set this
              bindings: { DATA_SOURCE: "jpl" },
              // Nothing leaves the machine, even if a test forgets to fake JPL
              outboundService: () =>
                new Response("Tests never use the network", { status: 599 }),
            },
          }),
        ],
        test: {
          name: "worker",
          include: ["{src,test}/**/*.test.ts"],
          exclude: ["test/routing.test.ts"],
        },
      },
      {
        // Tests above call the Worker directly, which skips static files. These
        // send requests to a locally running Worker that serves apps/web/dist
        test: {
          name: "routing",
          include: ["test/routing.test.ts"],
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
