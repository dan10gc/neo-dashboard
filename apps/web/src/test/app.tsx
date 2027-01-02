import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type Location,
  MemoryRouter,
  type NavigateFunction,
  useLocation,
  useNavigate,
} from "react-router";
import { onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-react";

import App from "@/App";
import { act } from "@/test/events";


type Viewport = readonly [width: number, height: number];

/** Viewport sizes to check layouts at, for `page.viewport` */
export const MOBILE: Viewport = [390, 844];
/** A phone held sideways */
export const SIDEWAYS: Viewport = [844, 390];
export const DESKTOP: Viewport = [1280, 900];

/** The first day of the saved week, 40 minutes after its last JPL check */
export const NOW = Date.parse("2026-12-26T17:40:00Z");

/**
 * Renders the whole app at a path, with a query client that doesn't retry. The
 * clock is set to `now`, as the page depends on how old the saved week is.
 */
export const renderApp = async (path = "/", now = NOW) => {
  vi.setSystemTime(now);
  onTestFinished(() => void vi.useRealTimers());

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let navigate: NavigateFunction;
  let location: Location;
  const History = () => {
    navigate = useNavigate();
    location = useLocation();
    return null;
  };

  const result = await render(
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
    /** Presses the browser's Forward button */
    goForward: () => act(async () => navigate(1)),
    /** Opens an address from the current page, as a shared link does */
    followLink: (address: string) => act(async () => navigate(address)),
    /** The current address, such as "/?asteroid=2026-YP" */
    address: () => location.pathname + location.search,
  };
};
