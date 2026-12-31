import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import { MemoryRouter, type NavigateFunction, useNavigate } from "react-router";

import App from "@/App";

type Viewport = readonly [width: number, height: number];

/** Viewport sizes to check layouts at, for `page.viewport` */
export const MOBILE: Viewport = [390, 844];
export const DESKTOP: Viewport = [1280, 900];

/** Renders the whole app at a path, with a query client that doesn't retry. */
export const renderApp = (path = "/") => {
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
