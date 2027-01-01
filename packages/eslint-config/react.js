import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import globals from "globals";

import { TEST_FILES, TS_FILES } from "./files.js";

/** For apps that run in the browser */
export const react = defineConfig([
  // Every file, because the scripts have code for the browser too
  { languageOptions: { globals: globals.browser } },
  {
    files: TS_FILES,
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: TEST_FILES,
    extends: [reactRefresh.configs.vite()],
  },
]);
