import { afterEach, vi } from "vitest";
import { cdp } from "vitest/browser";

interface ChromiumSession {
  send(method: string, params: Record<string, string>): Promise<unknown>;
}

const chromium = () => cdp() as unknown as ChromiumSession;

/** Sets the browser's time zone, e.g. "America/Los_Angeles". */
export const setTimeZone = (timezoneId: string) =>
  chromium().send("Emulation.setTimezoneOverride", { timezoneId });

/** Sets the browser's language for `Intl` and `toLocaleString`, e.g. "de-DE". */
export const setLanguage = (locale: string) =>
  chromium().send("Emulation.setLocaleOverride", { locale });

/** Restores the real clock, time zone and language after each test. */
export function resetBrowserSettingsAfterEach() {
  afterEach(async () => {
    vi.useRealTimers();
    await setTimeZone("");
    await setLanguage("");
  });
}
