import { defineConfig } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y-x";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import globals from "globals";

import { TEST_FILES, TS_FILES } from "./files.js";

/** For apps that run in the browser. Put it after `base` */
export const react = defineConfig([
  // Every file, because the scripts have code for the browser too
  { languageOptions: { globals: globals.browser } },
  {
    files: TS_FILES,
    extends: [reactHooks.configs.flat.recommended, jsxA11y.configs.recommended],
    rules: {
      "react-hooks/exhaustive-deps": "error",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["worker", "worker/*", "**/apps/worker/**", "**/worker/src/**"],
              allowTypeImports: true,
              message: "The page can only import types from the Worker.",
            },
            {
              group: ["cloudflare:*"],
              message: "Only the Worker has it.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.tsx"],
    rules: {
      "max-lines-per-function": [
        "warn",
        { max: 150, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: TEST_FILES,
    extends: [reactRefresh.configs.vite()],
  },
]);
