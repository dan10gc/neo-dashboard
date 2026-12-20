/**
 * `localStorage` access that never throws. Browsers can block storage or run
 * out of space, and saved preferences aren't worth crashing the app for.
 */

/** Returns the saved value, `null` if there is none, or `undefined` if storage can't be read. */
export function readStorage(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Failed to read "${key}" from localStorage:`, error);
    return undefined;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Failed to save "${key}" to localStorage:`, error);
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Failed to remove "${key}" from localStorage:`, error);
  }
}
