import { screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";

/** For tests of the drawer and sheet at `/`, with the saved week */
export const findPassesButton = () =>
  screen.findByRole("button", { name: "All passes · 34" });

export const findPanel = (name: string) =>
  screen.findByRole("dialog", { name });

export const expectNoPanel = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

/** Waits until a panel has finished sliding */
export const settled = (element: Element) =>
  waitFor(() => expect(element.getAnimations()).toEqual([]));

export const openPasses = async () => {
  await userEvent.click(await findPassesButton());
  const panel = await findPanel("All passes");
  await within(panel).findAllByRole("listitem");
  await settled(panel);
  return panel;
};

export const box = (element: Element) => element.getBoundingClientRect();

export const button = (panel: HTMLElement, name: string) =>
  within(panel).getByRole("button", { name });

/** An asteroid's row in the list */
export const row = (panel: HTMLElement, name: string) =>
  within(panel).getByRole("button", {
    name: (accessibleName) => accessibleName.startsWith(`${name} `),
  });

/** The part of a panel that scrolls */
export const content = (panel: HTMLElement) =>
  within(panel).getByRole("group", { name: "Content" });

export const findDetails = async (name: string) => {
  const panel = await findPanel(`Asteroid ${name}`);
  await within(panel).findByRole("heading", { level: 3, name });
  await settled(panel);
  return panel;
};

/** Opens an asteroid from the list */
export const openAsteroid = async (name: string) => {
  const list = await openPasses();
  await userEvent.click(row(list, name));
  return findDetails(name);
};
