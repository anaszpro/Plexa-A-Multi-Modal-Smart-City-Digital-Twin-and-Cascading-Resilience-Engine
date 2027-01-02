import type { Ref } from "react";
import Button from "@/components/common/Button";
import type { MapPoint } from "@/components/maps/types";
import type { ReplayState } from "../hooks/useReplay";
import IncidentDetails from "./IncidentDetails";
import IncidentList from "./IncidentList";
import styles from "./ReportEvidence.module.css";

interface ReportEvidenceProps {
  replay: ReplayState;
  timeZone: string;
  onSelect: (incidentId: string) => void;
  onLocate: (point: MapPoint) => void;
  /** Takes the keyboard focus when a report opens. */
  reportHeadingRef: Ref<HTMLHeadingElement>;
}

/** The reports of this hour: first the list, and after a click the details of one report. */
export default function ReportEvidence({
  replay: { reports, selectedReport },
  timeZone,
  onSelect,
  onLocate,
  reportHeadingRef,
}: ReportEvidenceProps) {
  if (selectedReport.incidentId) {
    return (
      <div className={styles.evidence}>
        <button
          type="button"
          className={styles.back}
          onClick={selectedReport.close}
        >
          ← All reports
        </button>
        <h3 ref={reportHeadingRef} tabIndex={-1}>
          {selectedReport.incident
            ? (selectedReport.incident.complaint_type ??
              "Unknown complaint type")
            : `Report ${selectedReport.incidentId}`}
        </h3>
        <SelectedReport
          report={selectedReport}
          timeZone={timeZone}
          onLocate={onLocate}
        />
      </div>
    );
  }

  const { incidents, total, loading } = reports;
  return (
    <div className={styles.evidence}>
      <h3>Incident reports</h3>
      <p role="status">
        {total === null
          ? loading
            ? "Loading the reports of this hour…"
            : "The reports of this hour are not available."
          : `Newest ${incidents.length.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} reports so far. None of them is verified.`}
      </p>
      <IncidentList
        incidents={incidents}
        timeZone={timeZone}
        onSelect={onSelect}
      />
      {total !== null && incidents.length < total && (
        <Button
          variant="secondary"
          disabled={loading}
          onClick={reports.loadMore}
        >
          {loading ? "Loading…" : "Load more reports"}
        </Button>
      )}
    </div>
  );
}

interface SelectedReportProps {
  report: ReplayState["selectedReport"];
  timeZone: string;
  onLocate: (point: MapPoint) => void;
}

function SelectedReport({ report, timeZone, onLocate }: SelectedReportProps) {
  const { incident, loading, error, retry } = report;
  if (loading) return <p role="status">Loading this report…</p>;
  if (error) {
    return (
      <>
        <p role="alert">{error}</p>
        <Button variant="secondary" onClick={retry}>
          Try again
        </Button>
      </>
    );
  }
  if (!incident) {
    return <p role="alert">This report could not be found at this hour.</p>;
  }

  const { latitude, longitude } = incident.location;
  return (
    <>
      <IncidentDetails incident={incident} timeZone={timeZone} />
      {latitude !== null && longitude !== null && (
        <Button
          variant="secondary"
          onClick={() => onLocate({ latitude, longitude })}
        >
          Show on map
        </Button>
      )}
    </>
  );
}
