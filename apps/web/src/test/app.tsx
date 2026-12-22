import { MemoryRouter } from "react-router";

import App from "@/App";

import { renderWithQueryClient } from "./dashboard";

type Viewport = readonly [width: number, height: number];

/** Viewport sizes to check layouts at, for `page.viewport` */
export const MOBILE: Viewport = [390, 844];
export const DESKTOP: Viewport = [1280, 900];

/** Renders the whole app at a path. */
export const renderApp = (path = "/") =>
  renderWithQueryClient(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
