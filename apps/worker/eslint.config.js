import { base, test, worker, zod } from "@neo-monitor/eslint-config";

export default [
  ...base,
  ...worker,
  ...zod,
  ...test,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: {
        // Two tsconfigs, because some files run in Node and not in the Worker
        projectService: false,
        project: ["./tsconfig.json", "./tsconfig.node.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
];
