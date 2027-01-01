import { useCallback, useState } from "react";
import type { Incident } from "@/types/incident";
import type { ReplayMoment } from "./useReplayClock";
import { useReportLookup } from "./useReportLookup";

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

  const { reports, loading, error, retry } = useReportLookup(
    moment,
    incidentId ? [incidentId] : [],
    loadedReports,
  );

  return {
    incidentId,
    /** Null while nothing is selected or loaded, and if the backend does not know the report. */
    incident: reports[0] ?? null,
    loading,
    error,
    retry,
    select: useCallback(
      (nextId: string) => setSelection({ incidentId: nextId, hour }),
      [hour],
    ),
    close: () => setSelection(NOTHING_SELECTED),
  };
}
