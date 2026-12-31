import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { renderApp } from "@/test/app";
import { worker } from "@/test/mocks/browser";

beforeEach(() => {
  worker.use(http.get("*/all-passes.tsx", () => HttpResponse.error()));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("offers a reload in the panel when its chunk fails, and the page still works", async () => {
  renderApp();
  await userEvent.click(
    await screen.findByRole("button", { name: "All passes · 34" })
  );

  const panel = await screen.findByRole("dialog", { name: "All passes" });
  expect(await within(panel).findByRole("alert")).toHaveTextContent(
    "This section couldn't load"
  );

  await userEvent.click(within(panel).getByRole("button", { name: "Close" }));
  // Out of reach until the panel has slid away
  await userEvent.click(await screen.findByRole("button", { name: "About" }));
  const about = await screen.findByRole("dialog", { name: "About" });
  expect(await within(about).findByRole("radiogroup")).toBeVisible();
});
