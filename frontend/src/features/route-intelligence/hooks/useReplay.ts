import type { Scenario } from "@/features/scenarios/scenarios";
import { useBackendReadiness } from "@/hooks/useBackendReadiness";
import { getLinkedReportIds } from "@/services/routes/costs";
import { useIncidentReports } from "./useIncidentReports";
import { usePlayback, useReplayClock } from "./useReplayClock";
import { useReportCounts } from "./useReportCounts";
import { useReportLookup } from "./useReportLookup";
import { type RouteEnds, useRouteComparison } from "./useRouteComparison";
import { useSelectedReport } from "./useSelectedReport";

export type ReplayState = ReturnType<typeof useReplay>;

interface ReplayOptions {
  /** Null in the city overview. Then nothing is loaded. */
  scenario: Scenario | null;
  /** The route to compare, once the user has chosen one. */
  route: RouteEnds | null;
  /** The tab "Evidence" counts the reports of every hour. That waits until it is open. */
  evidenceOpen: boolean;
}

/**
 * Everything the page shows for one hour of a scenario: the clock, the reports and the
 * route comparison. All of them use the same moment.
 */
export function useReplay({ scenario, route, evidenceOpen }: ReplayOptions) {
  const backend = useBackendReadiness({
    backend: scenario !== null,
    scenarioId: scenario?.id,
  });
  const backendReady = backend.readiness.state === "ready";

  const clock = useReplayClock(scenario);
  const moment = (backendReady && clock.moments[clock.hour - 1]) || null;
  // The hour after this one is loaded ahead, so the next step is instant.
  const nextMoment = (backendReady && clock.moments[clock.hour]) || null;

  const reports = useIncidentReports(moment, nextMoment);
  const comparison = useRouteComparison({
    moments: clock.moments,
    moment,
    nextMoment,
    route,
    reports,
  });

  const { response } = comparison;
  const linkedReports = useReportLookup(
    moment,
    response ? getLinkedReportIds(response) : [],
    reports.incidents,
  );
  const selectedReport = useSelectedReport(moment, [
    ...linkedReports.reports,
    ...reports.incidents,
  ]);
  const reportCounts = useReportCounts(
    clock.moments,
    evidenceOpen && reports.thisHourReady ? moment : null,
  );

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
    linkedReports,
    reportCounts,
    error,
    retry() {
      reports.retry();
      comparison.retry();
    },
  };
}
