import { useCallback, useState } from "react";
import { useRequests } from "@/hooks/useRequests";
import { fetchIncident } from "@/services/incidents/api";
import type { Incident } from "@/types/incident";
import type { ReplayMoment } from "./useReplayClock";

const NOTHING_SELECTED = { incidentId: "", hour: 0 };

/** The report that the user opened, from the list, the map or a road warning. */
export function useSelectedReport(
  moment: ReplayMoment | null,
  loadedReports: Incident[],
) {
  // A selection belongs to one hour, because an earlier hour may not know the report yet.
  const hour = moment?.hour ?? 0;
  const [selection, setSelection] = useState(NOTHING_SELECTED);
  const incidentId = (selection.hour === hour && selection.incidentId) || null;

  const loadedReport = loadedReports.find(
    ({ incident_id }) => incident_id === incidentId,
  );

  // A road warning can belong to an older report that is not in the list. It is loaded by its ID.
  const key = `hour ${hour} ${incidentId}`;
  const mustLoad = moment !== null && incidentId !== null && !loadedReport;
  const { answers, failure, retry } = useRequests<Incident | null>(
    mustLoad
      ? [
          {
            key,
            load: (signal) =>
              fetchIncident(
                moment.scenarioId,
                moment.asOfUtc,
                incidentId,
                signal,
              ),
            whatFailed: "Could not load this report.",
          },
        ]
      : [],
  );
  const failed = mustLoad && key === failure?.key;

  return {
    incidentId,
    /** Null while nothing is selected or loaded, and if the backend does not know the report. */
    incident: loadedReport ?? (mustLoad ? (answers[key] ?? null) : null),
    loading: mustLoad && !(key in answers) && !failed,
    error: failed ? failure.message : null,
    retry,
    select: useCallback(
      (nextId: string) => setSelection({ incidentId: nextId, hour }),
      [hour],
    ),
    close: () => setSelection(NOTHING_SELECTED),
  };
}
