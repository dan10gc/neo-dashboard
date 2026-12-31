import { defineConfig } from "eslint/config";

import { TS_FILES } from "./files.js";

const only = (runtime, names) =>
  names.map((name) => ({
    name,
    message: `Only ${runtime} has it, and this package runs in both the page and the Worker.`,
  }));

/** For packages that both the page and the Worker use */
export const shared = defineConfig([
  {
    files: TS_FILES,
    rules: {
      "no-restricted-globals": [
        "error",
        ...only("the browser", [
          "window",
          "document",
          "localStorage",
          "sessionStorage",
          "indexedDB",
          "location",
          "history",
          "requestAnimationFrame",
          "XMLHttpRequest",
        ]),
        ...only("the Worker", ["HTMLRewriter", "WebSocketPair"]),
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["cloudflare:*"],
              message: "Only the Worker has it.",
            },
            {
              group: ["react", "react/*", "react-dom", "react-dom/*"],
              message: "Only the page has React.",
            },
          ],
        },
      ],
    },
  },
]);
