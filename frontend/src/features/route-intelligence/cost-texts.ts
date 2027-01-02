import { findMainReason, hasRoadWarning } from "@/services/routes/costs";
import type { FoundRoutes } from "@/services/routes/schema";
import { formatMetres } from "./format";

/** Why the recommended route costs less, or why no other route does. */
export function describeReason(response: FoundRoutes) {
  const { shortest, recommended } = response.routes;
  const warningCost = formatMetres(shortest.penalties_m.road_warning);

  switch (findMainReason(response)) {
    case "road_warning":
      return `Road warnings add ${warningCost} eq. m to the shortest route. The recommended route ${
        recommended.penalties_m.road_warning > 0 ? "has fewer" : "avoids them"
      }.`;
    case "traffic":
      return `The recommended route has less estimated traffic. Its traffic penalty is ${formatMetres(
        recommended.penalties_m.traffic,
      )} instead of ${formatMetres(shortest.penalties_m.traffic)} eq. m.`;
    case "missing_traffic":
      return "The shortest route has more streets without a traffic estimate, and missing data adds to its cost. This does not prove that the other route has less traffic.";
    case null:
      return hasRoadWarning(response)
        ? `Road warnings add ${warningCost} eq. m, but no other route has a lower cost.`
        : "There is no road warning on this route at this hour. That does not mean the route is safe.";
  }
}

/** What missing traffic estimates mean for the comparison. Null if nothing is missing. */
export function describeMissingTraffic({
  changed_from_shortest,
  routes: { shortest, recommended },
}: FoundRoutes) {
  const routes = changed_from_shortest ? [shortest, recommended] : [shortest];
  const penalties = routes.map(
    ({ penalties_m }) => penalties_m.missing_traffic,
  );
  if (penalties.every((penalty) => penalty === 0)) return null;

  const added = `${penalties.map(formatMetres).join(" and ")} eq. m`;
  const nothingCovered = routes.every(
    ({ traffic_coverage }) => traffic_coverage.percent === 0,
  );
  return nothingCovered
    ? {
        title: "No traffic estimates for these streets.",
        text: `The backend adds a penalty for the missing data instead: ${added}. So this comparison says nothing about traffic.`,
      }
    : {
        title: "Some streets have no traffic estimate.",
        text: `For them, the backend adds a penalty for missing data: ${added}.`,
      };
}
