import type { Preview } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PostHog } from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import { BrowserRouter } from "react-router";
import { MINIMAL_VIEWPORTS } from "storybook/viewport";

import "../src/index.css";

// Ensure localStorage is available in Storybook
if (typeof globalThis !== 'undefined' && typeof globalThis.localStorage === 'undefined') {
  Object.assign(globalThis, {
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
    },
  });
}

// Mock PostHog client for Storybook
const mockPostHogClient = {
  capture: () => {},
  identify: () => {},
  reset: () => {},
  isFeatureEnabled: () => false,
  getFeatureFlag: () => undefined,
  onFeatureFlags: () => {},
  reloadFeatureFlags: () => {},
  setPersonProperties: () => {},
} as unknown as PostHog;

// Create a mock QueryClient for Storybook
// This prevents real API calls from being made in stories
const mockQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      enabled: false, // Disable all queries by default in Storybook
      retry: false,
      staleTime: Infinity,
    },
  },
});

const preview: Preview = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={mockQueryClient}>
        <PostHogProvider client={mockPostHogClient}>
          <BrowserRouter>
            <Story />
          </BrowserRouter>
        </PostHogProvider>
      </QueryClientProvider>
    ),
  ],

  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      options: {
        ...MINIMAL_VIEWPORTS,
        sideways: {
          name: "Phone held sideways",
          styles: { width: "844px", height: "390px" },
          type: "mobile",
        },
      },
    },
    backgrounds: {
      options: {
        dark: {
          name: "dark",
          value: "#0a0b0f",
        }
      }
    },
    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: "error",
    },
  },

  initialGlobals: {
    backgrounds: {
      value: "dark"
    }
  }
};

export default preview;
