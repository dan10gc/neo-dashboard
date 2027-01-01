import { defineConfig } from "eslint/config";
import zodPlugin from "eslint-plugin-zod";

import { TS_FILES } from "./files.js";

/** Only for workspaces that use Zod */
export const zod = defineConfig([
  { files: TS_FILES, extends: [zodPlugin.configs.recommended] },
]);
