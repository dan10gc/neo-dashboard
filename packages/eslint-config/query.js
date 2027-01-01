import pluginQuery from "@tanstack/eslint-plugin-query";
import { defineConfig } from "eslint/config";

import { TS_FILES } from "./files.js";

/** Only for workspaces that use React Query */
export const query = defineConfig([
  { files: TS_FILES, extends: [pluginQuery.configs["flat/recommended-strict"]] },
]);
