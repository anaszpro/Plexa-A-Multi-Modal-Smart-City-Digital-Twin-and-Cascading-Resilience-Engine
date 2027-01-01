import { requestJson } from "@/services/api-client";
import { apiIncidentPageSchema } from "./api-schema";

/** The backend sends at most 200 reports at once, the newest first. */
export const REPORTS_PER_PAGE = 200;

/** One page of the incident reports that were known at this moment of a scenario. */
export function fetchIncidents(
  scenarioId: string,
  asOfUtc: string,
  offset: number,
  signal?: AbortSignal,
) {
  return requestJson("/incidents", apiIncidentPageSchema, {
    query: {
      scenario: scenarioId,
      as_of_utc: asOfUtc,
      limit: REPORTS_PER_PAGE,
      offset,
    },
    signal,
  });
}

/** How many reports were known at this moment of a scenario. */
export async function fetchReportCount(
  scenarioId: string,
  asOfUtc: string,
  signal?: AbortSignal,
) {
  const { pagination } = await requestJson(
    "/incidents",
    apiIncidentPageSchema,
    {
      query: { scenario: scenarioId, as_of_utc: asOfUtc, limit: 1, offset: 0 },
      signal,
    },
  );
  return pagination.total;
}

/** One report by its ID, or null if it was not known at this moment. */
export async function fetchIncident(
  scenarioId: string,
  asOfUtc: string,
  incidentId: string,
  signal?: AbortSignal,
) {
  const page = await requestJson("/incidents", apiIncidentPageSchema, {
    query: {
      scenario: scenarioId,
      as_of_utc: asOfUtc,
      limit: 1,
      offset: 0,
      incident_id: incidentId,
    },
    signal,
  });

  return (
    page.incidents.find((incident) => incident.incident_id === incidentId) ??
    null
  );
}
