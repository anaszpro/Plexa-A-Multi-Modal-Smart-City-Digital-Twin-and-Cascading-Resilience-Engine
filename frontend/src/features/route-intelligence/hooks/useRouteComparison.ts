import { useState } from "react";
import { type PlannedRequest, useRequests } from "@/hooks/useRequests";
import { fetchRoute } from "@/services/routes/api";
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

function planComparison(
  { scenarioId, hour, asOfUtc }: ReplayMoment,
  route: RouteEnds,
): PlannedRequest<RouteResponse> {
  return {
    key: `${scenarioId} hour ${hour} ${getRouteId(route)}`,
    load: (signal) => fetchRoute({ scenarioId, asOfUtc, ...route }, signal),
    whatFailed: "Could not compare the routes.",
  };
}

interface RouteComparisonOptions {
  /** Every hour of the scenario. */
  moments: ReplayMoment[];
  /** The hour that is shown, and the one after it. */
  moment: ReplayMoment | null;
  nextMoment: ReplayMoment | null;
  route: RouteEnds | null;
  /** Whether the reports of these two hours have arrived. */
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
  moments,
  moment,
  nextMoment,
  route,
  reports,
}: RouteComparisonOptions) {
  // "Compare all hours" counts for one route. A new route starts without it.
  const [fullReplayOf, setFullReplayOf] = useState<string | null>(null);
  const routeId = route && getRouteId(route);
  const comparesAllHours = routeId !== null && fullReplayOf === routeId;

  const everyHour = route
    ? moments.map((each) => planComparison(each, route))
    : [];
  const thisHour = (moment && everyHour[moment.hour - 1]) ?? null;
  const nextHour = (nextMoment && everyHour[nextMoment.hour - 1]) ?? null;
  const reportsReady = reports.thisHourReady && reports.nextHourReady;

  // What the user looks at comes first. The other hours fill the time in between.
  const { answers, failure, retry } = useRequests(
    [
      reports.thisHourReady ? thisHour : null,
      reports.nextHourReady ? nextHour : null,
      ...(moment && comparesAllHours && reportsReady ? everyHour : []),
    ].filter((request) => request !== null),
  );
  const response = thisHour ? (answers[thisHour.key] ?? null) : null;
  const failed = thisHour !== null && thisHour.key === failure?.key;
  const answersByHour = everyHour.map(({ key }) => answers[key] ?? null);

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

    /** One answer per hour for this route. Null for the hours that were not compared yet. */
    answersByHour,
    /** True as soon as one of these answers has a route with its costs. */
    hasCosts: answersByHour.some((answer) => answer?.route_found),
    allHours: {
      wanted: comparesAllHours,
      error: (comparesAllHours && failure?.message) || null,
      compare: () => setFullReplayOf(routeId),
      stop: () => setFullReplayOf(null),
    },
  };
}
