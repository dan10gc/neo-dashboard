import { act as reactAct } from "react";
import type { Locator } from "vitest/browser";

/**
 * Makes a change that isn't the visitor's, such as moving the clock, and waits
 * until React has shown it. Clicks and keys don't need it: use `userEvent`, and
 * `expect.element` or `expect.poll` to wait for the result.
 */
export const act = async (change: () => unknown) => {
  // React only accepts `act` while this is on, and warns about every other
  // update meanwhile. `vitest-browser-react` also turns it on only this briefly
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    await reactAct(async () => {
      await change();
    });
  } finally {
    globalThis.IS_REACT_ACT_ENVIRONMENT = false;
  }
};

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

type FireInit = PointerEventInit & WheelEventInit & KeyboardEventInit;

const createEvent = (type: string, init: FireInit) => {
  const all = { bubbles: true, cancelable: true, composed: true, ...init };
  if (type === "wheel") return new WheelEvent(type, all);
  if (type.startsWith("key")) return new KeyboardEvent(type, all);
  if (type.startsWith("mouse")) return new MouseEvent(type, all);
  return new PointerEvent(type, all);
};

/**
 * Sends one event to an element, for tests that need exact pointers, such as a
 * pinch. Resolves to `false` when the page prevented the browser's own action.
 * React finds out that the mouse left from `mouseout`, not from `mouseleave`.
 */
export const fire = async (
  target: Element | Locator,
  type: string,
  init: FireInit = {}
) => {
  const element = target instanceof Element ? target : target.element();
  let isAllowed = true;
  await act(() => {
    isAllowed = element.dispatchEvent(createEvent(type, init));
  });
  return isAllowed;
};
