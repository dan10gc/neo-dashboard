import { defineWranglerConfig } from "wrangler/experimental-config";

/** How `cf` builds and runs the Worker. The Worker itself is in cloudflare.config.ts */
export default defineWranglerConfig({
  assetsDirectory: "../web/dist",
  sendMetrics: false,
  dev: { port: 8787 },
});
