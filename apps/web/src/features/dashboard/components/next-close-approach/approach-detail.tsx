import { formatUtcDate } from "@/lib/dates";

interface ApproachDetailProps {
  currentApproach: {
    name: string;
    epoch_date_close_approach: number;
    miss_distance_km: number;
    miss_distance_au: number;
    velocity: number;
  };
}

export const ApproachDetail = ({ currentApproach }: ApproachDetailProps) => {
  return (
    <>
      {/* Asteroid Name */}
      <div className="mb-6">
        <div className="eyebrow mb-2">
          Object Designation
        </div>
        <div className="text-2xl font-bold text-foreground font-mono">
          {currentApproach.name}
        </div>
      </div>

      <div className="space-y-3 mb-6">
        {/* Approach Date - Inline */}
        <div className="flex items-center justify-between">
          <div className="eyebrow">
            Approach Date
          </div>
          <div className="text-sm font-mono text-foreground">
            {formatUtcDate(currentApproach.epoch_date_close_approach, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        </div>

        {/* Miss Distance - Inline */}
        <div className="flex items-center justify-between">
          <div className="eyebrow">
            Miss Distance
          </div>
          <div className="text-right">
            <div className="text-sm font-mono text-foreground">
              {currentApproach.miss_distance_km.toLocaleString()} km
            </div>
            <div className="text-xs font-mono text-subtle">
              ({currentApproach.miss_distance_au.toFixed(4)} AU)
            </div>
          </div>
        </div>

        {/* Velocity - Inline */}
        <div className="flex items-center justify-between">
          <div className="eyebrow">
            Relative Velocity
          </div>
          <div className="text-sm font-mono text-foreground">
            {currentApproach.velocity.toLocaleString()} km/h
          </div>
        </div>
      </div>
    </>
  );
};
