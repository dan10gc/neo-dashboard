import { core } from "@neo-monitor/eslint-config";

export default [
  ...core,
  { settings: { "import-x/core-modules": ["cloudflare:test", "cloudflare:workers"] } },
];
