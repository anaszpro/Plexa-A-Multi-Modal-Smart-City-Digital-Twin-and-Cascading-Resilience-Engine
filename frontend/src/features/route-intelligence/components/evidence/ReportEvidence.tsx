import type { Ref } from "react";
import Button from "@/components/common/Button";
import ErrorMessage from "@/components/common/ErrorMessage";
import type { MapPoint } from "@/components/maps/types";
import type { Replay } from "@/features/scenarios/scenarios";
import type { ReplayState } from "../../hooks/useReplay";
import IncidentDetails from "./IncidentDetails";
import IncidentList from "./IncidentList";
import ReportArrivals from "./ReportArrivals";
import styles from "./ReportEvidence.module.css";

interface ReportEvidenceProps {
  state: ReplayState;
  replay: Replay;
  onSelect: (incidentId: string) => void;
  onLocate: (point: MapPoint) => void;
  /** Takes the keyboard focus when a report opens. */
  reportHeadingRef: Ref<HTMLHeadingElement>;
}

/** The reports of this hour: first an overview, and after a click one report in detail. */
export default function ReportEvidence({
  state,
  replay,
  onSelect,
  onLocate,
  reportHeadingRef,
}: ReportEvidenceProps) {
  const { clock, comparison, reportCounts, selectedReport } = state;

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
          timeZone={replay.timeZone}
          onLocate={onLocate}
        />
      </div>
    );
  }

  return (
    <div className={styles.evidence}>
      {comparison.response?.route_found && (
        <LinkedReports
          linked={state.linkedReports}
          timeZone={replay.timeZone}
          onSelect={onSelect}
        />
      )}

      <h3>All reports</h3>
      {reportCounts.error ? (
        <ErrorMessage onRetry={reportCounts.retry}>
          {reportCounts.error}
        </ErrorMessage>
      ) : (
        <ReportArrivals
          totals={reportCounts.totals}
          replay={replay}
          hour={clock.hour}
          onChangeHour={clock.goTo}
        />
      )}
      <ReportList
        reports={state.reports}
        timeZone={replay.timeZone}
        onSelect={onSelect}
      />
    </div>
  );
}

interface LinkedReportsProps {
  linked: ReplayState["linkedReports"];
  timeZone: string;
  onSelect: (incidentId: string) => void;
}

/** The reports behind the road warnings of the two routes. */
function LinkedReports({ linked, timeZone, onSelect }: LinkedReportsProps) {
  const { reports, loading, error, retry } = linked;

  return (
    <>
      <h3>Linked to these routes</h3>
      {error && <ErrorMessage onRetry={retry}>{error}</ErrorMessage>}
      {loading && <p role="status">Loading the linked reports…</p>}
      {reports.length > 0 ? (
        <IncidentList
          label="Reports linked to these routes"
          incidents={reports}
          timeZone={timeZone}
          onSelect={onSelect}
        />
      ) : (
        !loading &&
        !error && (
          <p>
            No report at this hour. That does not mean that the routes are safe.
          </p>
        )
      )}
    </>
  );
}

interface ReportListProps {
  reports: ReplayState["reports"];
  timeZone: string;
  onSelect: (incidentId: string) => void;
}

/** The newest reports of this hour, and more of them on request. */
function ReportList({ reports, timeZone, onSelect }: ReportListProps) {
  const { incidents, total, loading, loadMore } = reports;
  const withoutLocation = incidents.filter(
    ({ location }) => location.coordinate_status === "missing",
  ).length;
  const format = (count: number) => count.toLocaleString("en-US");

  if (total === null) {
    return (
      <p role="status">
        {loading
          ? "Loading the reports of this hour…"
          : "The reports of this hour are not available."}
      </p>
    );
  }
  return (
    <>
      <p role="status">
        The newest {format(incidents.length)} of {format(total)} reports. None
        of them is verified.
        {withoutLocation > 0 &&
          ` ${format(withoutLocation)} without a location ${withoutLocation === 1 ? "is" : "are"} not on the map.`}
      </p>
      <IncidentList
        label="Newest reports"
        incidents={incidents}
        timeZone={timeZone}
        onSelect={onSelect}
      />
      {incidents.length < total && (
        <Button variant="secondary" disabled={loading} onClick={loadMore}>
          {loading ? "Loading…" : "Load more reports"}
        </Button>
      )}
    </>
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
  if (error) return <ErrorMessage onRetry={retry}>{error}</ErrorMessage>;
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
