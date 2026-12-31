import { defineConfig, globalIgnores } from "eslint/config";

import { TEST_FILES, TS_FILES } from "./files.js";

const MODULE_LET = [
  'Program > VariableDeclaration[kind="let"]',
  'Program > ExportNamedDeclaration > VariableDeclaration[kind="let"]',
].join(", ");

/**
 * For Cloudflare Workers. Put it after `base`. The Workers globals come from
 * the generated types, and TypeScript reports the ones that don't exist
 */
export const worker = defineConfig([
  globalIgnores(["**/worker-configuration.d.ts"]),
  {
    files: TS_FILES,
    settings: {
      "import-x/core-modules": ["cloudflare:test", "cloudflare:workers"],
    },
    rules: {
      // The Worker can stop before a promise that nothing waits for is done
      "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: false }],
      "no-restricted-globals": [
        "error",
        ...["window", "document", "localStorage", "sessionStorage"].map(
          (name) => ({ name, message: "Workers don't have it." }),
        ),
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message:
            "For tokens and IDs, use Web Crypto: crypto.randomUUID() or crypto.getRandomValues().",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*"],
              message: "The Worker doesn't use React.",
            },
            {
              group: ["web", "web/*", "**/apps/web/**", "**/web/src/**"],
              message: "The Worker can't import from the page.",
            },
          ],
        },
      ],
    },
  },
  {
    files: TS_FILES,
    // Tests keep their setup in variables like these
    ignores: TEST_FILES,
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: MODULE_LET,
          message:
            "One Worker instance answers many requests, so they would share this variable.",
        },
      ],
    },
  },
]);
