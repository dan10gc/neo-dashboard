import { core, react } from "@neo-monitor/eslint-config";
import storybook from "eslint-plugin-storybook";

export default [...core, ...react, ...storybook.configs["flat/recommended"]];
