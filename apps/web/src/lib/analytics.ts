/**
 * Analytics event type definitions
 *
 * This file provides type-safe event tracking helpers for PostHog.
 * Import posthog directly and use these types for autocomplete and consistency.
 */

import posthog from 'posthog-js';

import type { AlertLevel } from './transformers';
import type { UnitSystem } from './units';

// ============================================================================
// Event Types & Properties
// ============================================================================

export type AnalyticsEvents = {
  // Dashboard events
  dashboard_viewed: {
    is_first_visit?: boolean;
  };

  // Alert card events
  contributing_factors_expanded: {
    alert_level: string;
    alert_score: number;
  };

  // Footer links
  understanding_alerts_clicked: {
    source: 'footer';
    from_page: 'dashboard' | 'not_found';
  };

  back_to_dashboard_clicked: {
    source: 'footer';
    from_page: 'close_approach_info';
  };

  // Settings events
  settings_opened: {
    section: 'main' | 'location' | 'display' | 'notifications' | 'tracking' | 'privacy' | 'about';
  };

  unit_changed: {
    old_value: UnitSystem;
    new_value: UnitSystem;
  };

  notifications_toggled: {
    enabled: boolean;
    notification_type?: 'approaches' | 'observable' | 'hazardous' | 'achievements';
  };

  theme_changed: {
    new_theme: 'dark' | 'light';
  };

  data_cleared: Record<string, never>;

  // Existing event
  close_approach_learn_more_clicked: {
    alert_level: AlertLevel["name"];
    alert_score: AlertLevel["score"];
    total_hazardous: number;
    source: string;
  };
};

// ============================================================================
// Type-safe tracking helper
// ============================================================================

/**
 * Type-safe wrapper around posthog.capture
 * Provides autocomplete and type checking for event names and properties
 */
export function trackEvent<T extends keyof AnalyticsEvents>(
  eventName: T,
  properties?: AnalyticsEvents[T]
): void {
  posthog.capture(eventName, properties);
}
