import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import importPlugin from "eslint-plugin-import";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "coverage", ".wrangler", ".cloudflare"]),
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    plugins: { import: importPlugin },
    settings: {
      "import/core-modules": ["cloudflare:test", "cloudflare:workers"],
      "import/resolver": { typescript: { alwaysTryTypes: true } },
    },
    // The same import rules as apps/web
    rules: {
      "sort-imports": [
        "error",
        { ignoreDeclarationSort: true, allowSeparatedGroups: true },
      ],
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "import/first": "error",
      "import/newline-after-import": "error",
      "import/no-duplicates": "error",
    },
  },
]);
