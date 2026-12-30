import { requestJson } from "@/services/api-client";
import { apiIncidentPageSchema } from "./api-schema";

const REPORTS_PER_PAGE = 20;

/** One page of the incident reports known at this replay hour. */
export function fetchIdaIncidents(
  asOfUtc: string,
  offset: number,
  signal?: AbortSignal,
) {
  return requestJson("/incidents", apiIncidentPageSchema, {
    query: {
      scenario: "ida",
      as_of_utc: asOfUtc,
      limit: REPORTS_PER_PAGE,
      offset,
    },
    signal,
  });
}

/** One report by its ID, or null if it is not known at this replay hour. */
export async function fetchIdaIncident(
  asOfUtc: string,
  incidentId: string,
  signal?: AbortSignal,
) {
  const page = await requestJson("/incidents", apiIncidentPageSchema, {
    query: {
      scenario: "ida",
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
