import type { RouteEndpoint } from "@/features/scenarios/scenarios";
import type { EndpointCandidate, RoadPoint } from "@/services/routes/schema";

/** A click further away than this does not belong to any road. */
export const MAX_ROAD_DISTANCE_M = 250;

export function isSameRoadPoint(a: RoadPoint, b: RoadPoint) {
  return a.node_id === b.node_id && a.node_level === b.node_level;
}

/** Turns a road point near the click into an endpoint with a name for the planner. */
export function createEndpoint(candidate: EndpointCandidate): RouteEndpoint {
  const { node_id, node_level, latitude, longitude, distance_from_pin_m } =
    candidate;

  return {
    node_id,
    node_level,
    latitude,
    longitude,
    label: `Nearest road · ${Math.round(distance_from_pin_m)} m away`,
  };
}

type PointSearch =
  | { found: true; nearby: EndpointCandidate[] }
  | { found: false; problem: string };

/** Decides whether the road points near a click can be used. The closest one comes first. */
export function checkRoadPoints(
  candidates: EndpointCandidate[],
  otherEnd: RoadPoint | null,
): PointSearch {
  const nearby = candidates.filter(
    ({ distance_from_pin_m }) => distance_from_pin_m <= MAX_ROAD_DISTANCE_M,
  );

  if (nearby.length === 0) {
    return {
      found: false,
      problem: `There is no road within ${MAX_ROAD_DISTANCE_M} m of that spot. Choose a spot closer to a road.`,
    };
  }
  if (otherEnd && isSameRoadPoint(nearby[0], otherEnd)) {
    return {
      found: false,
      problem:
        "Start and destination are the same road point. Choose a spot farther away.",
    };
  }
  return { found: true, nearby };
}
