import { expect } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { find, findAll } from "@/test/locators";

/** For tests of the drawer and sheet at `/`, with the saved week */
export const findPassesButton = () =>
  find(page.getByRole("button", { name: "All passes · 34" }));

export const findPanel = (name: string) =>
  find(page.getByRole("dialog", { name }));

export const expectNoPanel = () =>
  expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

/** Waits until a panel has finished sliding */
export const settled = (panel: Locator) =>
  expect.poll(() => panel.element().getAnimations()).toEqual([]);

export const openPasses = async () => {
  await userEvent.click(await findPassesButton());
  const panel = await findPanel("All passes");
  await findAll(panel.getByRole("listitem"));
  await settled(panel);
  return panel;
};

export const button = (panel: Locator, name: string) =>
  panel.getByRole("button", { name });

/** An asteroid's row in the list */
export const row = (panel: Locator, name: string) =>
  panel.getByRole("button", {
    name: new RegExp(`^${name.replace(/[()]/g, "\\$&")} `),
  });

/** The part of a panel that scrolls */
export const content = (panel: Locator) =>
  panel.getByRole("group", { name: "Content" });

/**
 * Waits for an asteroid's details. The locator it returns finds the details of
 * whichever asteroid is open, so it still works after "Next asteroid".
 */
export const findDetails = async (name: string) => {
  const panel = await findPanel(`Asteroid ${name}`);
  await find(panel.getByRole("heading", { level: 3, name }));
  await settled(panel);
  return page.getByRole("dialog", { name: /^Asteroid / });
};

/** Opens an asteroid from the list */
export const openAsteroid = async (name: string) => {
  const list = await openPasses();
  await userEvent.click(row(list, name));
  return findDetails(name);
};
