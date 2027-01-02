import type { FoundRoutes, Route, RouteResponse } from "./schema";

type Penalty = keyof Route["penalties_m"];

const PENALTIES: Penalty[] = ["road_warning", "traffic", "missing_traffic"];

/** True if the backend added a road-warning penalty to one of the two routes. */
export function hasRoadWarning(response: RouteResponse) {
  if (!response.route_found) return false;
  const { shortest, recommended } = response.routes;
  return [shortest, recommended].some(
    ({ penalties_m }) => penalties_m.road_warning > 0,
  );
}

/** The IDs of the reports behind the road warnings. Both routes can share a report. */
export function getLinkedReportIds(response: RouteResponse) {
  if (!response.route_found) return [];
  const { shortest, recommended } = response.routes;
  const warnings = [
    ...shortest.safety_warnings,
    ...recommended.safety_warnings,
  ];
  return [...new Set(warnings.map(({ incident_id }) => incident_id))];
}

/** How much lower the cost of the recommended route is, in percent of the shortest one. */
export function getCostReduction({ routes }: FoundRoutes) {
  const shortest = routes.shortest.routing_cost_m;
  if (shortest === 0) return 0;
  return ((shortest - routes.recommended.routing_cost_m) / shortest) * 100;
}

/**
 * Why the recommended route costs less: the penalty that differs most between the two
 * routes. Null if the shortest route also has the lowest cost.
 */
export function findMainReason(response: FoundRoutes): Penalty | null {
  if (!response.changed_from_shortest) return null;

  const { shortest, recommended } = response.routes;
  const getSaving = (penalty: Penalty) =>
    shortest.penalties_m[penalty] - recommended.penalties_m[penalty];

  return PENALTIES.reduce((main, penalty) =>
    getSaving(penalty) > getSaving(main) ? penalty : main,
  );
}
