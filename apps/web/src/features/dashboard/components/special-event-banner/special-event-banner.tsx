import { animated, useSpring } from "@react-spring/web";
import {
  AlertTriangle,
  ChevronDown,
  Orbit,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";

import { trackEvent } from "@/lib/analytics";
import { DATE_WITH_YEAR, formatUtcDate } from "@/lib/dates";
import type { SpecialEvent } from "@/types/special-events";

interface SpecialEventBannerProps {
  event: SpecialEvent;
  onDismiss?: () => void;
  isDismissible?: boolean;
  defaultExpanded?: boolean;
}

/**
 * Collapsible banner component for highlighting special astronomical events
 * Starts as a thin banner, expands to show full details on click
 * Designed for integration with real-time feed architecture
 */
export function SpecialEventBanner({
  event,
  onDismiss,
  isDismissible = true,
  defaultExpanded = false,
}: SpecialEventBannerProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Calculate days until event (needed for hooks)
  const daysUntil = Math.ceil(
    (event.eventTimestamp - Date.now()) / (1000 * 60 * 60 * 24)
  );

  const isPast = daysUntil < 0;
  const isToday = daysUntil === 0;

  // React Spring animation for smooth expand/collapse - MUST be called before any returns
  const contentAnimation = useSpring({
    maxHeight: isExpanded ? "1000px" : "0px",
    opacity: isExpanded ? 1 : 0,
    marginTop: isExpanded ? 16 : 0,
    config: { tension: 280, friction: 60 },
  });

  const chevronRotation = useSpring({
    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
    config: { tension: 300, friction: 25 },
  });

  const titleAnimation = useSpring({
    fontSize: isExpanded ? "1.125rem" : "0.875rem", // text-lg (18px) to text-sm (14px)
    config: { tension: 280, friction: 60 },
  });

  const iconAnimation = useSpring({
    width: isExpanded ? 28 : 20,
    height: isExpanded ? 28 : 20,
    config: { tension: 280, friction: 60 },
  });

  const badgeAnimation = useSpring({
    padding: isExpanded ? "0.125rem 0.5rem" : "0.125rem 0.375rem", // py-0.5 px-2 to py-0.5 px-1.5
    config: { tension: 280, friction: 60 },
  });

  const handleDismiss = () => {
    trackEvent('special_event_dismissed', {
      event_id: event.id,
      event_type: event.type,
    });
    setIsVisible(false);
    onDismiss?.();
  };

  const toggleExpanded = () => {
    const willBeExpanded = !isExpanded;

    if (willBeExpanded) {
      trackEvent('special_event_expanded', {
        event_id: event.id,
        event_type: event.type,
        event_name: event.name,
        priority: event.priority,
      });
    }

    setIsExpanded(willBeExpanded);
  };

  // Early return AFTER all hooks
  if (!isVisible) return null;

  // Icon mapping based on event type
  const iconMap = {
    comet: Orbit,
    interstellar_object: Orbit,
    meteor_shower: Sparkles,
    unusual_neo: Orbit,
    mission_related: Orbit,
  };

  const Icon = iconMap[event.type];

  // PHA events use the PHA colour, as in the table
  const getColorClasses = () => {
    if (event.isPotentiallyHazardous) {
      return {
        border: "border-pha/50",
        bg: "bg-pha/5",
        icon: "text-pha",
        badge: "bg-pha/10 text-pha border-pha/50",
      };
    }

    return {
      border: "border-link/50",
      bg: "bg-link/5",
      icon: "text-link",
      badge: "bg-link/10 text-link border-link/50",
    };
  };

  const colors = getColorClasses();

  // Format distance with proper units
  const formatDistance = () => {
    const { value, unit } = event.distance;
    if (unit === "AU") {
      return `${value.toFixed(2)} AU`;
    }
    if (unit === "km") {
      return `${(value / 1_000_000).toFixed(2)}M km`;
    }
    return `${value.toFixed(1)} ${unit}`;
  };

  // Determine if we should show the "new" pulse animation
  const shouldShowNewPulse =
    !isExpanded && (event.priority === "critical" || event.priority === "high");

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0%, 100% {
            opacity: 0.3;
            transform: translateX(-100%);
          }
          50% {
            opacity: 0.6;
            transform: translateX(100%);
          }
        }
      `}</style>
      <div
        className={`
          relative overflow-hidden rounded-md border
          ${colors.border} ${colors.bg}
          backdrop-blur-sm
        `}
      >
        {/* Animated gradient border pulse for collapsed new events */}
        {shouldShowNewPulse && !isPast && (
          <div
            className="absolute inset-0 rounded-md pointer-events-none animate-pulse"
            style={{
              background: `linear-gradient(90deg,
              transparent 0%,
              ${
                event.isPotentiallyHazardous
                  ? "color-mix(in srgb, var(--pha) 15%, transparent)"
                  : "color-mix(in srgb, var(--link) 15%, transparent)"
              } 50%,
              transparent 100%)`,
              animation: "shimmer 3s ease-in-out infinite",
            }}
          />
        )}

        {/* Animated background pulse for expanded critical events. The gradient sets
            the strength, as the animation overrides opacity. At 10%, the labels
            over it have a contrast of about 5:1 */}
        {event.priority === "critical" && !isPast && isExpanded && (
          <div
            className="absolute inset-0 animate-pulse"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${
                event.isPotentiallyHazardous
                  ? "color-mix(in srgb, var(--pha) 10%, transparent)"
                  : "color-mix(in srgb, var(--link) 10%, transparent)"
              } 0%, transparent 70%)`,
            }}
          />
        )}

        <div className="relative px-4 py-3">
          {/* Header Row - Always Visible */}
          <div className="flex items-center gap-3">
            <animated.div
              className={`shrink-0 ${colors.icon}`}
              style={iconAnimation}
            >
              <Icon className="w-full h-full" />
            </animated.div>

            <div className="flex-1 flex items-center justify-between gap-4 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <animated.h3
                  className="font-mono font-semibold text-foreground"
                  style={titleAnimation}
                >
                  {event.name}
                </animated.h3>
                {event.isPotentiallyHazardous && (
                  <animated.span
                    className="inline-flex items-center gap-1 rounded text-xs font-medium border border-pha/50 bg-pha/10 font-mono uppercase text-pha"
                    style={badgeAnimation}
                  >
                    <AlertTriangle size={isExpanded ? 12 : 10} />
                    Potentially hazardous
                  </animated.span>
                )}
                {!isExpanded && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {isPast
                      ? "Past Event"
                      : isToday
                      ? "Today!"
                      : `${daysUntil} days`}
                  </span>
                )}
              </div>

              {/* Expand/Collapse Button - Fixed Position */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={toggleExpanded}
                  className={`flex items-center gap-2 p-1.5 rounded hover:bg-accent transition-colors ${colors.icon}`}
                  aria-label={
                    isExpanded ? "Collapse details" : "Expand details"
                  }
                >
                  {!isExpanded && (
                    <span className="text-xs text-subtle hidden sm:inline">
                      Expand
                    </span>
                  )}
                  <animated.div style={chevronRotation}>
                    <ChevronDown className="w-4 h-4" />
                  </animated.div>
                </button>

                {isDismissible && (
                  <button
                    onClick={handleDismiss}
                    className={`
                    shrink-0 p-1 rounded hover:bg-accent
                    transition-colors ${colors.icon}
                  `}
                    aria-label="Dismiss notification"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Expanded Content - Animated */}
          <animated.div style={contentAnimation} className="overflow-hidden">
            {/* Badges Row */}
            <div className="flex items-center gap-2 flex-wrap mb-3 ml-11">
              <span
                className={`px-2 py-0.5 rounded text-xs font-mono border ${colors.badge}`}
              >
                {event.type.replace("_", " ").toUpperCase()}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-mono border ${colors.badge}`}
              >
                {event.origin.replace("_", " ").toUpperCase()}
              </span>
            </div>

            {/* Description */}
            <div className="ml-11">
              <p className="text-sm text-muted-foreground mb-4">{event.description}</p>

              {/* Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="eyebrow block">Distance</span>
                  <span className="font-mono text-foreground">
                    {formatDistance()}
                  </span>
                </div>

                <div>
                  <span className="eyebrow block">Event Date</span>
                  <span className="font-mono text-foreground">
                    {formatUtcDate(event.eventDate, DATE_WITH_YEAR)}
                  </span>
                </div>

                <div>
                  <span className="eyebrow block">Time Until</span>
                  <span className="font-mono text-foreground">
                    {isPast
                      ? "Past Event"
                      : isToday
                      ? "Today!"
                      : `${daysUntil} days`}
                  </span>
                </div>

                {event.velocity && (
                  <div>
                    <span className="eyebrow block">Velocity</span>
                    <span className="font-mono text-foreground">
                      {event.velocity.value.toLocaleString()}{" "}
                      {event.velocity.unit}
                    </span>
                  </div>
                )}

                {event.diameter && (
                  <div>
                    <span className="eyebrow block">Diameter</span>
                    <span className="font-mono text-foreground">
                      {event.diameter.min.toFixed(1)}-
                      {event.diameter.max.toFixed(1)} {event.diameter.unit}
                    </span>
                  </div>
                )}
              </div>

              {/* Significance note if available */}
              {event.metadata?.significance && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground italic">
                    {event.metadata.significance}
                  </p>
                </div>
              )}
            </div>
          </animated.div>
        </div>
      </div>
    </>
  );
}
