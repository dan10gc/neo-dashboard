import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import { MemoryRouter, type NavigateFunction, useNavigate } from "react-router";
import { onTestFinished, vi } from "vitest";

import App from "@/App";

type Viewport = readonly [width: number, height: number];

/** Viewport sizes to check layouts at, for `page.viewport` */
export const MOBILE: Viewport = [390, 844];
export const DESKTOP: Viewport = [1280, 900];

/** The first day of the saved week, 40 minutes after its last JPL check */
export const NOW = Date.parse("2026-12-26T17:40:00Z");

/**
 * Renders the whole app at a path, with a query client that doesn't retry. The
 * clock is set to `now`, as the page depends on how old the saved week is.
 */
export const renderApp = (path = "/", now = NOW) => {
  vi.setSystemTime(now);
  onTestFinished(() => void vi.useRealTimers());

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let navigate: NavigateFunction;
  const History = () => {
    navigate = useNavigate();
    return null;
  };

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <History />
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
  return {
    ...result,
    /** Presses the browser's Back button */
    goBack: () => act(async () => navigate(-1)),
  };
};
