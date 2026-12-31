import { bindings, defineConfig, triggers } from "cf/config";

import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(({ isPreview, mode }) => ({
  worker: {
    // Must match the Worker's name in Cloudflare, or its builds fail
    name: "neo-monitor",
    entrypoint,
    compatibilityDate: "2026-12-17",
    // Without this, opening an unknown /api or /assets address in the browser
    // returns the page with status 200 instead of our 404
    compatibilityFlags: ["assets_navigation_has_no_effect"],
    workersDev: true,
    observability: { enabled: true },
    // Don't add runWorkerFirst: missing script files would return HTML
    assets: { notFoundHandling: "single-page-application" },
    triggers: [triggers.scheduled({ schedule: "0 * * * *" })],
    env: {
      ASSETS: bindings.assets(),
      // No id: Cloudflare creates the storage on the first deploy
      SAVED_WEEK: isPreview ? undefined : bindings.kv({}),
      // Only the deployed Worker calls JPL. "saved" is the example response in
      // the repo, not the week in SAVED_WEEK
      DATA_SOURCE: bindings.text(
        mode === "production" && !isPreview ? "jpl" : "saved",
      ),
    },
  },
}));
