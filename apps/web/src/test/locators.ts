import { expect } from "vitest";
import { type Locator, locators } from "vitest/browser";

/** Waits until an element is on the page, and returns its locator */
export const find = async (locator: Locator) => {
  await expect.element(locator).toBeInTheDocument();
  return locator;
};

/** An element's place and size */
export const box = (target: Element | Locator) =>
  (target instanceof Element
    ? target
    : target.element()
  ).getBoundingClientRect();

/** Waits until there is at least one, and returns all of them */
export const findAll = async (locator: Locator) => {
  await find(locator.first());
  return locator.elements();
};

locators.extend({
  getByCss: (selector) => `css=${selector}`,
});

declare module "vitest/browser" {
  interface LocatorSelectors {
    /** For what has no role, name or text. Prefer those, as a visitor does */
    getByCss: (selector: string) => Locator;
  }
}
