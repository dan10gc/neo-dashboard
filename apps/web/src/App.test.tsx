import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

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
  await render(
    <MemoryRouter initialEntries={["/close-approach-info"]}>
      <App />
    </MemoryRouter>
  );
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("This section couldn't load");

  await userEvent.click(page.getByRole("link", { name: "Back to this week" }));

  await expect
    .element(page.getByText("Command center content"))
    .toBeInTheDocument();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});
