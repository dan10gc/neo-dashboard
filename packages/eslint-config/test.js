import { defineConfig } from "eslint/config";

import { TEST_FILES } from "./files.js";

/** Put it last, so it can turn rules off */
export const test = defineConfig([
  {
    files: TEST_FILES,
    rules: {
      "max-lines-per-function": "off",
      // Reports `expect(object.method)`, which never calls the method
      "@typescript-eslint/unbound-method": "off",
    },
  },
]);
