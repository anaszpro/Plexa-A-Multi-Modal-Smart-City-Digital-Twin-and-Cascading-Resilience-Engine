import { type PlannedRequest, useRequests } from "@/hooks/useRequests";
import { fetchRoute } from "@/services/routes/api";
import { hasRoadWarning } from "@/services/routes/costs";
import type { RoadPoint, RouteResponse } from "@/services/routes/schema";
import type { ReplayMoment } from "./useReplayClock";

export interface RouteEnds {
  origin: RoadPoint;
  destination: RoadPoint;
}

/** The same text for the same two road points, for example "0018022M to 9033797M". */
function getRouteId({ origin, destination }: RouteEnds) {
  return [origin, destination]
    .map(({ node_id, node_level }) => node_id + node_level)
    .join(" to ");
}

function getKey(scenarioId: string, hour: number, route: RouteEnds) {
  return `${scenarioId} hour ${hour} ${getRouteId(route)}`;
}

function planComparison(
  { scenarioId, hour, asOfUtc }: ReplayMoment,
  route: RouteEnds,
): PlannedRequest<RouteResponse> {
  return {
    key: getKey(scenarioId, hour, route),
    load: (signal) => fetchRoute({ scenarioId, asOfUtc, ...route }, signal),
    whatFailed: "Could not compare the routes.",
  };
}

interface RouteComparisonOptions {
  moment: ReplayMoment | null;
  nextMoment: ReplayMoment | null;
  route: RouteEnds | null;
  /** Whether the reports of this hour, and of the next one, have arrived. */
  reports: { thisHourReady: boolean; nextHourReady: boolean };
}

/**
 * The route comparison for the hour of the replay. When the hour changes, the same route
 * is compared again. Without a route, nothing is asked.
 *
 * The backend answers one request at a time. Reports take a moment and a comparison takes
 * seconds, so the comparison of an hour waits until the reports of that hour have arrived.
 */
export function useRouteComparison({
  moment,
  nextMoment,
  route,
  reports,
}: RouteComparisonOptions) {
  const thisHour = moment && route ? planComparison(moment, route) : null;
  const nextHour =
    nextMoment && route ? planComparison(nextMoment, route) : null;

  const { answers, failure, retry } = useRequests(
    [
      reports.thisHourReady ? thisHour : null,
      reports.nextHourReady ? nextHour : null,
    ].filter((request) => request !== null),
  );
  const response = thisHour ? (answers[thisHour.key] ?? null) : null;
  const failed = thisHour !== null && thisHour.key === failure?.key;

  return {
    response,
    loading: thisHour !== null && !response && !failed,
    error: failed ? failure.message : null,
    retry,
    // A failed request also counts: the replay moves on, and the next hour shows the message.
    nextHourReady:
      nextHour === null ||
      nextHour.key in answers ||
      nextHour.key === failure?.key,

    /** True if this route was already compared for that hour and had a road warning. */
    hasWarning(hour: number) {
      if (!moment || !route) return false;
      const answer = answers[getKey(moment.scenarioId, hour, route)];
      return answer !== undefined && hasRoadWarning(answer);
    },
  };
}
