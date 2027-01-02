import path from "path";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { configDefaults, defineConfig } from "vitest/config";

// Vitest changes these objects, so each project needs its own
const chromium = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: "chromium" as const }],
  screenshotFailures: false,
  // Names and texts have to match in full
  locators: { exact: true },
});

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        ...configDefaults.exclude,
        'src/test/',
        '**/mockData',
        '.storybook/',
        'storybook-static/'
      ],
      include: ['src/**/*.{ts,tsx,js,jsx}']
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'web',
          globals: true,
          browser: chromium(),
          setupFiles: "./src/test/setup.ts",
          // Loading and drawing a section for the first time can take longer than
          // the default second on a slow machine, such as CI
          expect: { poll: { timeout: 10_000 } },
          include: ['src/**/*.{test,spec}.{js,ts,jsx,tsx}'],
          exclude: [...configDefaults.exclude, '.storybook', 'storybook-static'],
        },
      },
      {
        // Runs every story as a test. A crash or an accessibility problem fails it
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(__dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: chromium(),
        },
      },
    ],
  }
});
