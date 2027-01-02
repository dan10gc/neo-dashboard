import { HttpResponse, http } from "msw";
import { afterEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { renderApp } from "@/test/app";
import { find } from "@/test/locators";
import { worker } from "@/test/mocks/browser";

afterEach(() => {
  vi.restoreAllMocks();
});

it("shows the alert and the list before the scene has loaded, and a reload when it can't", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  let fail = () => {};
  const failed = new Promise<void>((resolve) => {
    fail = resolve;
  });
  worker.use(
    http.get("*/scene/scene.tsx", async () => {
      await failed;
      return HttpResponse.error();
    })
  );
  await renderApp();

  await expect
    .element(page.getByRole("button", { name: /^Alert level/ }))
    .toBeVisible();
  await expect.element(page.getByText("Loading the 3D view…")).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "All passes · 34" }));
  await find(page.getByRole("dialog", { name: "All passes" }));
  await userEvent.keyboard("{Escape}");

  fail();

  await expect
    .element(page.getByText("The 3D view couldn't load"))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Reload" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: /^Alert level/ }))
    .toBeVisible();
});
