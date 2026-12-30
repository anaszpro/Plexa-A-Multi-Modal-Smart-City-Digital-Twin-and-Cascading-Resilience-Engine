import type { FoundRoutes, RouteResponse } from "./schema";

/** True if the backend added a road-warning penalty to one of the two routes. */
export function hasRoadWarning(response: RouteResponse) {
  if (!response.route_found) return false;
  const { shortest, recommended } = response.routes;
  return [shortest, recommended].some(
    ({ penalties_m }) => penalties_m.road_warning > 0,
  );
}

/** How much lower the cost of the recommended route is, in percent of the shortest one. */
export function getCostReduction({ routes }: FoundRoutes) {
  const shortest = routes.shortest.routing_cost_m;
  if (shortest === 0) return 0;
  return ((shortest - routes.recommended.routing_cost_m) / shortest) * 100;
}
