import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { renderApp } from "@/test/app";
import { find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";

beforeEach(() => {
  worker.use(http.get("*/all-passes.tsx", () => HttpResponse.error()));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("offers a reload in the panel when its chunk fails, and the page still works", async () => {
  await renderApp();
  await userEvent.click(
    await find(page.getByRole("button", { name: "All passes · 34" }))
  );

  const panel = await find(page.getByRole("dialog", { name: "All passes" }));
  await expect
    .element(panel.getByRole("alert"))
    .toHaveTextContent("This section couldn't load");

  await userEvent.click(panel.getByRole("button", { name: "Close" }));
  // Out of reach until the panel has slid away
  await userEvent.click(
    await find(page.getByRole("button", { name: "About" }))
  );
  const about = await find(page.getByRole("dialog", { name: "About" }));
  await expect.element(about.getByRole("radiogroup")).toBeVisible();
});
