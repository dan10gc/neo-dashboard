import { animated, useSpring } from "@react-spring/web";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { usePostHog } from "posthog-js/react";
import { Link } from "react-router";

import { Card } from "@/components/ui/card";
import type { CloseApproachAssessment } from "@/lib/transformers";

interface CloseApproachAssessmentProps {
  assessment: CloseApproachAssessment;
}

/** Colours for alert scores 1 to 5 */
const LEVEL_STYLES = [
  { textColor: "text-level-1", bgColor: "bg-level-1/5", borderColor: "var(--level-1)" },
  { textColor: "text-level-2", bgColor: "bg-level-2/5", borderColor: "var(--level-2)" },
  { textColor: "text-level-3", bgColor: "bg-level-3/5", borderColor: "var(--level-3)" },
  { textColor: "text-level-4", bgColor: "bg-level-4/5", borderColor: "var(--level-4)" },
  { textColor: "text-level-5", bgColor: "bg-level-5/5", borderColor: "var(--level-5)" },
];

const AnimatedCard = animated(Card);

export function CloseApproachAssessment({
  assessment,
}: CloseApproachAssessmentProps) {
  const posthog = usePostHog();

  const { totalScore, closeApproachLevel, totalHazardous } = assessment;

  // A score of 0 means no PHAs, which looks the same as level 1
  const { textColor, bgColor, borderColor } =
    LEVEL_STYLES[Math.max(totalScore, 1) - 1];

  // Pulse animation - pulse for alert scores 3-5 (higher concern)
  const springs = useSpring({
    from: { borderOpacity: 0.5 },
    to: async (next) => {
      // Pulse for alert scores 3, 4, 5 (NOTABLE and NOTEWORTHY)
      if (totalScore >= 3) {
        while (true) {
          await next({ borderOpacity: 1 });
          await next({ borderOpacity: 0.5 });
        }
      } else {
        // No animation for scores 0, 1, 2 (No PHAs, ROUTINE, TRACKED)
        await next({ borderOpacity: 0.5 });
      }
    },
    config: { tension: 180, friction: 12 },
  });

  const handleOnClickLearnMore = () => {
    posthog?.capture("close_approach_learn_more_clicked", {
      alert_level: closeApproachLevel,
      alert_score: totalScore,
      total_hazardous: totalHazardous,
      source: "close_approach_assessment_card",
    });
  };

  return (
    <AnimatedCard
      className={`${bgColor} gap-0 p-6`}
      style={{
        borderColor: springs.borderOpacity.to(
          (opacity) => `color-mix(in srgb, ${borderColor} ${opacity * 100}%, transparent)`
        ),
      }}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between">
        {/* Left Column - Text Info */}
        <div>
          <div className="flex items-center gap-2 eyebrow">
            <ShieldAlert className="h-4 w-4" />
            <span>Close Approach Alert</span>
          </div>
          <div
            className={`${textColor} font-mono font-bold text-2xl uppercase tracking-wide`}
          >
            {closeApproachLevel}
          </div>
          <div
            className={`flex items-center gap-2 ${textColor} font-mono text-sm`}
          >
            <span className="animate-pulse">●</span>
            <span>Based on Proximity</span>
          </div>
        </div>

        {/* Right Column - Proximity Score */}
        <div className="flex items-center justify-center mr-2">
          <div className={`${textColor} font-mono font-bold text-7xl leading-none`}>
            {totalScore}
          </div>
        </div>
      </div>

      {/* Alert Info Row */}
      <div className="mt-4 pt-4">
        <div className="flex items-center justify-between text-sm">
          <div className="text-muted-foreground">
            Alert based on closest PHA approach distance
          </div>
          <div className="text-muted-foreground font-mono">
            Alert Score: <span className={textColor}>{totalScore}</span>/5
          </div>
        </div>
      </div>

      {/* Learn More Link */}
      <div className="mt-4 pt-4 border-t border-border">
        <Link
          to="/close-approach-info"
          onClick={handleOnClickLearnMore}
          className="inline-flex items-center gap-1 text-xs text-subtle hover:text-link transition-colors font-mono group"
        >
          <span>Learn more about alert levels</span>
          <ArrowRight className="h-3 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </AnimatedCard>
  );
}
