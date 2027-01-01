import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

  it("checks the sky-watch flag", () => {
    mockUseFeatureFlagEnabled.mockReturnValue(true);
    renderHook(() => useSkyWatchEnabled());
    expect(mockUseFeatureFlagEnabled).toHaveBeenCalledWith(SKY_WATCH_FLAG);
  });

  it("is on when the PostHog flag is on", () => {
    mockUseFeatureFlagEnabled.mockReturnValue(true);
    const { result } = renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(true);
  });

  it("is off when the PostHog flag is off", () => {
    mockUseFeatureFlagEnabled.mockReturnValue(false);
    const { result } = renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(false);
  });

  it("is unknown for a second while flags load, and then off", () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { result } = renderHook(() => useSkyWatchEnabled());

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current).toBeUndefined();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });

  it("stays off when the flag arrives late, until the next visit", () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { result, rerender, unmount } = renderHook(() => useSkyWatchEnabled());
    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    mockUseFeatureFlagEnabled.mockReturnValue(true);
    rerender();
    expect(result.current).toBe(false);

    unmount();
    const nextVisit = renderHook(() => useSkyWatchEnabled());
    expect(nextVisit.result.current).toBe(true);
  });

  it("doesn't wait again on the next visit when the flag never arrived", () => {
    vi.useFakeTimers();
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { unmount } = renderHook(() => useSkyWatchEnabled());
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    unmount();

    const nextVisit = renderHook(() => useSkyWatchEnabled());

    expect(nextVisit.result.current).toBe(false);
  });

  describe("in local development", () => {
    beforeEach(() => {
      vi.stubEnv("MODE", "development");
      mockUseFeatureFlagEnabled.mockReturnValue(false);
    });

    it("is on whatever the PostHog flag says", () => {
      const { result } = renderHook(() => useSkyWatchEnabled());
      expect(result.current).toBe(true);
    });

    it("follows the flag with VITE_FEATURE_SKY_WATCH=false", () => {
      vi.stubEnv("VITE_FEATURE_SKY_WATCH", "false");
      const { result } = renderHook(() => useSkyWatchEnabled());
      expect(result.current).toBe(false);
    });
  });

  it("is forced on by VITE_FEATURE_SKY_WATCH=true", () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    mockUseFeatureFlagEnabled.mockReturnValue(false);
    const { result } = renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(true);
  });
});
