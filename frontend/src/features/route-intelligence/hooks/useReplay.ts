import type { Scenario } from "@/features/scenarios/scenarios";
import { useBackendReadiness } from "@/hooks/useBackendReadiness";
import { useIncidentReports } from "./useIncidentReports";
import { usePlayback, useReplayClock } from "./useReplayClock";
import { type RouteEnds, useRouteComparison } from "./useRouteComparison";
import { useSelectedReport } from "./useSelectedReport";

export type ReplayState = ReturnType<typeof useReplay>;

/**
 * Everything the page shows for one hour of a scenario: the clock, the reports and the
 * route comparison. All of them use the same moment. Without a scenario, nothing is loaded.
 */
export function useReplay(scenario: Scenario | null, route: RouteEnds | null) {
  const backend = useBackendReadiness(scenario?.id ?? null);
  const backendReady = backend.readiness.state === "ready";

  const clock = useReplayClock(scenario);
  const moment = backendReady ? clock.moment : null;
  const nextMoment = backendReady ? clock.nextMoment : null;

  const reports = useIncidentReports(moment, nextMoment);
  const comparison = useRouteComparison({
    moment,
    nextMoment,
    route,
    reports,
  });
  const selectedReport = useSelectedReport(moment, reports.incidents);

  // Without the backend or after an error the replay waits. "Try again" lets it go on.
  const error = reports.error ?? comparison.error;
  const canPlay = backendReady && !error;
  const playing = clock.playing && canPlay;
  usePlayback({
    playing,
    hour: clock.hour,
    nextHourReady: reports.nextHourReady && comparison.nextHourReady,
    onNextHour: clock.advance,
  });

  return {
    backend,
    clock,
    playing,
    canPlay,
    reports,
    comparison,
    selectedReport,
    error,
    retry() {
      reports.retry();
      comparison.retry();
    },
  };
}
