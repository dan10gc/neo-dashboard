import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "vitest-browser-react";

import { act } from "@/test/events";


import {
  SKY_WATCH_FLAG,
  resetSkyWatchFlagWait,
  useSkyWatchEnabled,
} from "./useSkyWatchEnabled";

const mockUseFeatureFlagEnabled =
  vi.fn<(flag: string) => boolean | undefined>();
vi.mock("posthog-js/react", () => ({
  useFeatureFlagEnabled: (flag: string) => mockUseFeatureFlagEnabled(flag),
}));

describe("useSkyWatchEnabled", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetSkyWatchFlagWait();
    vi.unstubAllEnvs();
    mockUseFeatureFlagEnabled.mockReset();
  });

  it("checks the sky-watch flag", async () => {
    mockUseFeatureFlagEnabled.mockReturnValue(true);
    await renderHook(() => useSkyWatchEnabled());
    expect(mockUseFeatureFlagEnabled).toHaveBeenCalledWith(SKY_WATCH_FLAG);
  });

  it("is on when the PostHog flag is on", async () => {
    mockUseFeatureFlagEnabled.mockReturnValue(true);
    const { result } = await renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(true);
  });

  it("is off when the PostHog flag is off", async () => {
    mockUseFeatureFlagEnabled.mockReturnValue(false);
    const { result } = await renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(false);
  });

  it("is unknown for a second while flags load, and then off", async () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { result } = await renderHook(() => useSkyWatchEnabled());

    await act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current).toBeUndefined();

    await act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });

  it("stays off when the flag arrives late, until the next visit", async () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { result, rerender, unmount } = await renderHook(() =>
      useSkyWatchEnabled()
    );
    await act(() => {
      vi.advanceTimersByTime(1_000);
    });

    mockUseFeatureFlagEnabled.mockReturnValue(true);
    await rerender();
    expect(result.current).toBe(false);

    await unmount();
    const nextVisit = await renderHook(() => useSkyWatchEnabled());
    expect(nextVisit.result.current).toBe(true);
  });

  it("doesn't wait again on the next visit when the flag never arrived", async () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { unmount } = await renderHook(() => useSkyWatchEnabled());
    await act(() => {
      vi.advanceTimersByTime(1_000);
    });
    await unmount();

    const nextVisit = await renderHook(() => useSkyWatchEnabled());

    expect(nextVisit.result.current).toBe(false);
  });

  describe("in local development", () => {
    beforeEach(() => {
      vi.stubEnv("MODE", "development");
      mockUseFeatureFlagEnabled.mockReturnValue(false);
    });

    it("is on whatever the PostHog flag says", async () => {
      const { result } = await renderHook(() => useSkyWatchEnabled());
      expect(result.current).toBe(true);
    });

    it("follows the flag with VITE_FEATURE_SKY_WATCH=false", async () => {
      vi.stubEnv("VITE_FEATURE_SKY_WATCH", "false");
      const { result } = await renderHook(() => useSkyWatchEnabled());
      expect(result.current).toBe(false);
    });
  });

  it("is forced on by VITE_FEATURE_SKY_WATCH=true", async () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    mockUseFeatureFlagEnabled.mockReturnValue(false);
    const { result } = await renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(true);
  });
});
