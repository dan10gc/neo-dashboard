import { afterEach, vi } from "vitest";
import { cdp } from "vitest/browser";

interface ChromiumSession {
  send(method: string, params: Record<string, unknown>): Promise<unknown>;
}

const chromium = () => cdp() as unknown as ChromiumSession;

/** Sets the browser's time zone, e.g. "America/Los_Angeles". */
export const setTimeZone = (timezoneId: string) =>
  chromium().send("Emulation.setTimezoneOverride", { timezoneId });

/** Sets the browser's language for `Intl` and `toLocaleString`, e.g. "de-DE". */
export const setLanguage = (locale: string) =>
  chromium().send("Emulation.setLocaleOverride", { locale });

/** Sets whether the browser asks for reduced motion. */
export const setReducedMotion = (reduced: boolean) =>
  chromium().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: reduced ? "reduce" : "" },
    ],
  });

/** Restores the real clock, time zone, language and motion setting after each test. */
export function resetBrowserSettingsAfterEach() {
  afterEach(async () => {
    vi.useRealTimers();
    await setTimeZone("");
    await setLanguage("");
    await setReducedMotion(false);
  });
}
