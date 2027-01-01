import posthog from "posthog-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { trackEvent } from "./analytics";

// Mock posthog
vi.mock("posthog-js", () => ({
  default: {
    capture: vi.fn(),
  },
}));

describe("analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("trackEvent", () => {
    it("should call posthog.capture with event name and properties", () => {
      trackEvent("dashboard_viewed", { is_first_visit: true });

      expect(posthog.capture).toHaveBeenCalledWith("dashboard_viewed", {
        is_first_visit: true,
      });
      expect(posthog.capture).toHaveBeenCalledTimes(1);
    });

    it("should call posthog.capture with event name only when no properties", () => {
      trackEvent("dashboard_viewed");

      expect(posthog.capture).toHaveBeenCalledWith(
        "dashboard_viewed",
        undefined
      );
      expect(posthog.capture).toHaveBeenCalledTimes(1);
    });

    it("should track settings_opened event", () => {
      trackEvent("settings_opened", { section: "privacy" });

      expect(posthog.capture).toHaveBeenCalledWith("settings_opened", {
        section: "privacy",
      });
    });

    it("should track unit_changed event", () => {
      trackEvent("unit_changed", {
        old_value: "metric",
        new_value: "imperial",
      });

      expect(posthog.capture).toHaveBeenCalledWith("unit_changed", {
        old_value: "metric",
        new_value: "imperial",
      });
    });

    it("should track notifications_toggled event with all properties", () => {
      trackEvent("notifications_toggled", {
        enabled: true,
        notification_type: "approaches",
      });

      expect(posthog.capture).toHaveBeenCalledWith("notifications_toggled", {
        enabled: true,
        notification_type: "approaches",
      });
    });

    it("should track notifications_toggled event without optional notification_type", () => {
      trackEvent("notifications_toggled", {
        enabled: false,
      });

      expect(posthog.capture).toHaveBeenCalledWith("notifications_toggled", {
        enabled: false,
      });
    });

    it("should track theme_changed event", () => {
      trackEvent("theme_changed", { new_theme: "dark" });

      expect(posthog.capture).toHaveBeenCalledWith("theme_changed", {
        new_theme: "dark",
      });
    });

    it("should track data_cleared event with empty properties", () => {
      trackEvent("data_cleared", {});

      expect(posthog.capture).toHaveBeenCalledWith("data_cleared", {});
    });

    it("should track close_approach_learn_more_clicked event", () => {
      trackEvent("close_approach_learn_more_clicked", {
        alert_level: "Close",
        alert_score: 3,
        total_hazardous: 5,
        source: "dashboard",
      });

      expect(posthog.capture).toHaveBeenCalledWith(
        "close_approach_learn_more_clicked",
        {
          alert_level: "Close",
          alert_score: 3,
          total_hazardous: 5,
          source: "dashboard",
        }
      );
    });

    it("should handle multiple consecutive event tracking calls", () => {
      trackEvent("dashboard_viewed", { is_first_visit: true });
      trackEvent("theme_changed", { new_theme: "dark" });
      trackEvent("settings_opened", { section: "main" });

      expect(posthog.capture).toHaveBeenCalledTimes(3);
    });

    it("should track contributing_factors_expanded event", () => {
      trackEvent("contributing_factors_expanded", {
        alert_level: "Tracked",
        alert_score: 2,
      });

      expect(posthog.capture).toHaveBeenCalledWith(
        "contributing_factors_expanded",
        {
          alert_level: "Tracked",
          alert_score: 2,
        }
      );
    });
  });
});
