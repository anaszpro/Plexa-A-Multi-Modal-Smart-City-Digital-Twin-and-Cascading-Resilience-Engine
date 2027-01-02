import { type PlannedRequest, useRequests } from "@/hooks/useRequests";
import { fetchIncident } from "@/services/incidents/api";
import type { Incident } from "@/types/incident";
import type { ReplayMoment } from "./useReplayClock";

/**
 * Finds reports by their ID. A road warning can belong to an older report that is not in
 * the list of the newest ones. Such a report is loaded once and kept.
 */
export function useReportLookup(
  moment: ReplayMoment | null,
  incidentIds: string[],
  loadedReports: Incident[],
) {
  const findLoaded = (incidentId: string) =>
    loadedReports.find(({ incident_id }) => incident_id === incidentId);

  const requests: PlannedRequest<Incident | null>[] = moment
    ? incidentIds
        .filter((incidentId) => !findLoaded(incidentId))
        .map((incidentId) => ({
          key: incidentId,
          load: (signal) =>
            fetchIncident(
              moment.scenarioId,
              moment.asOfUtc,
              incidentId,
              signal,
            ),
          whatFailed: "Could not load this report.",
        }))
    : [];
  const { answers, failure, retry } = useRequests(requests);
  const failed = requests.some(({ key }) => key === failure?.key);

  return {
    /** In the order of the IDs, without those that are still on their way. */
    reports: incidentIds.flatMap(
      (incidentId) => findLoaded(incidentId) ?? answers[incidentId] ?? [],
    ),
    loading: !failed && requests.some(({ key }) => !(key in answers)),
    error: failed && failure ? failure.message : null,
    retry,
  };
}
