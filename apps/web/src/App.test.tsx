import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { worker } from "@/test/mocks/browser";

import App from "./App";

vi.mock("./routes/command-center", () => ({
  CommandCenterRoute: () => <p>Command center content</p>,
}));

beforeEach(() => {
  worker.use(
    http.get("*/close-approach-info.tsx", () => HttpResponse.error())
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("recovers from a failed info page chunk when navigating away", async () => {
  render(
    <MemoryRouter initialEntries={["/close-approach-info"]}>
      <App />
    </MemoryRouter>
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "This section couldn't load"
  );

  fireEvent.click(screen.getByRole("link", { name: "Back to this week" }));

  expect(await screen.findByText("Command center content")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
