import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";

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
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
};
