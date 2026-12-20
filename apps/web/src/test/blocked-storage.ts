import { vi } from "vitest";

/**
 * Makes every use of `localStorage` throw, as Chrome does when the user blocks
 * site data. Undo it with `vi.restoreAllMocks()`.
 */
export const blockStorage = () =>
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Access is denied", "SecurityError");
  });
