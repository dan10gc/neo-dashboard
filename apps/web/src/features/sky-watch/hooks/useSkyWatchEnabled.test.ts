import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SKY_WATCH_FLAG, useSkyWatchEnabled } from "./useSkyWatchEnabled";

const mockUseFeatureFlagEnabled = vi.fn();
vi.mock("posthog-js/react", () => ({
  useFeatureFlagEnabled: (flag: string) => mockUseFeatureFlagEnabled(flag),
}));

describe("useSkyWatchEnabled", () => {
  afterEach(() => {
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

  it("is off while flags are loading or PostHog is unavailable", () => {
    mockUseFeatureFlagEnabled.mockReturnValue(undefined);
    const { result } = renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(false);
  });

  it("is forced on by VITE_FEATURE_SKY_WATCH=true", () => {
    vi.stubEnv("VITE_FEATURE_SKY_WATCH", "true");
    mockUseFeatureFlagEnabled.mockReturnValue(false);
    const { result } = renderHook(() => useSkyWatchEnabled());
    expect(result.current).toBe(true);
  });
});
