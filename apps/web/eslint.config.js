import { base, query, react, test } from "@neo-monitor/eslint-config";
import storybook from "eslint-plugin-storybook";

export default [
  ...base,
  ...react,
  ...query,
  ...storybook.configs["flat/recommended"],
  ...test,
];
