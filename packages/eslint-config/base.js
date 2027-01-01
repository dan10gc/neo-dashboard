import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import importX from "eslint-plugin-import-x";
import globals from "globals";
import tseslint from "typescript-eslint";

import { TS_FILES } from "./files.js";

/** Rules that don't need types, for every file */
export const core = defineConfig([
  globalIgnores([
    "**/dist",
    "**/coverage",
    "**/storybook-static",
    "**/.cloudflare",
    "**/.wrangler",
    "**/public/mockServiceWorker.js",
  ]),
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: { globals: globals.node },
  },
  { files: TS_FILES, extends: [tseslint.configs.recommended] },
  {
    plugins: { "import-x": importX },
    settings: {
      "import-x/internal-regex": "^@/",
      "import-x/resolver-next": [
        createTypeScriptImportResolver({ alwaysTryTypes: true }),
      ],
    },
    rules: {
      "sort-imports": [
        "error",
        // import-x/order sorts the declarations
        { ignoreDeclarationSort: true, allowSeparatedGroups: true },
      ],
      "import-x/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "import-x/first": "error",
      "import-x/newline-after-import": "error",
      "import-x/no-duplicates": "error",
    },
  },
]);

/** `core`, and the rules for all TypeScript. They read types from the nearest tsconfig.json */
export const base = defineConfig([
  core,
  {
    files: TS_FILES,
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      complexity: ["warn", 12],
      "max-lines-per-function": [
        "warn",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
    },
  },
]);
