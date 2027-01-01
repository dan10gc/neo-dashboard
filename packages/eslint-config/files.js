export const TS_FILES = ["**/*.{ts,tsx}"];

/** Stories count as tests, because they also run as tests */
export const TEST_FILES = [
  "**/*.{test,spec}.{ts,tsx}",
  "**/*.stories.{ts,tsx}",
  "**/test/**",
];
