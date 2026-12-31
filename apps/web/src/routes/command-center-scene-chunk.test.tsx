import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { renderApp } from "@/test/app";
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
  renderApp();

  expect(
    await screen.findByRole("button", { name: /^Alert level/ })
  ).toBeVisible();
  expect(screen.getByText("Loading the 3D view…")).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "All passes · 34" })
  );
  await screen.findByRole("dialog", { name: "All passes" });
  await userEvent.keyboard("{Escape}");

  fail();

  expect(await screen.findByText("The 3D view couldn't load")).toBeVisible();
  expect(await screen.findByRole("button", { name: "Reload" })).toBeVisible();
  expect(screen.getByRole("button", { name: /^Alert level/ })).toBeVisible();
});
