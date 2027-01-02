import type { RouteEndpoint } from "@/features/scenarios/scenarios";
import type { EndpointRole } from "@/services/routes/api";
import type { EndpointCandidate, RoadPoint } from "@/services/routes/schema";
import { createEndpoint, isSameRoadPoint } from "../../route-planning";
import styles from "./RoadPointOptions.module.css";

interface RoadPointOptionsProps {
  origin: RouteEndpoint | null;
  destination: RouteEndpoint | null;
  nearbyPoints: Record<EndpointRole, EndpointCandidate[]>;
  onChange: (role: EndpointRole, endpoint: RouteEndpoint) => void;
}

/** Lets the user take another road point near the click, for example on a bridge. */
export default function RoadPointOptions({
  origin,
  destination,
  nearbyPoints,
  onChange,
}: RoadPointOptionsProps) {
  const fields = [
    { role: "origin", label: "Start", chosen: origin, other: destination },
    {
      role: "destination",
      label: "Destination",
      chosen: destination,
      other: origin,
    },
  ] as const;
  const adjustable = fields.filter(
    ({ role, chosen }) => chosen && nearbyPoints[role].length > 1,
  );
  if (adjustable.length === 0) return null;

  const isPoint = (point: RoadPoint | null) => (candidate: RoadPoint) =>
    point !== null && isSameRoadPoint(candidate, point);

  return (
    <details className={styles.options}>
      <summary>Adjust road points</summary>
      {adjustable.map(({ role, label, chosen, other }) => {
        const candidates = nearbyPoints[role];

        return (
          <label key={role}>
            {label}
            <select
              value={candidates.findIndex(isPoint(chosen))}
              onChange={(event) => {
                const candidate = candidates[Number(event.target.value)];
                onChange(role, createEndpoint(candidate));
              }}
            >
              {candidates.map((candidate, index) => (
                <option
                  key={index}
                  value={index}
                  disabled={isPoint(other)(candidate)}
                >
                  {index === 0 ? "Closest" : `Option ${index + 1}`} ·{" "}
                  {candidate.distance_from_pin_m.toFixed(1)} m away
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </details>
  );
}
