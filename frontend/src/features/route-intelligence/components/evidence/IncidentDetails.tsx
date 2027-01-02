import { describeClassification } from "@/services/incidents/classification";
import { formatStreetName } from "@/services/routes/street-names";
import type { Incident } from "@/types/incident";
import { formatReportTime } from "../../format";
import styles from "./IncidentDetails.module.css";

const ROAD_ASSOCIATION = {
  matched: "Matched to a road",
  not_assessed: "Not assessed",
  not_available: "Not matched to a road",
};

interface IncidentDetailsProps {
  incident: Incident;
  timeZone: string;
}

/** Everything the backend knows about one report, and how sure we can be about it. */
export default function IncidentDetails({
  incident,
  timeZone,
}: IncidentDetailsProps) {
  const { location, time, source, classification } = incident;
  const { category, label } = describeClassification(classification);
  const isSynthetic = source.kind === "synthetic";

  return (
    <div className={styles.details}>
      <p>{incident.descriptor || "No description supplied"}</p>

      <p
        className={styles.classification}
        style={{ borderColor: `var(--color-map-${category})` }}
      >
        <strong>{label} · Unverified</strong>
        {isSynthetic && "Made-up example for testing. "}A report or a rule match
        does not confirm a hazard or a closed road.
      </p>

      <dl>
        <dt>Reported</dt>
        <dd>
          {time.created_utc_assumed
            ? `${formatReportTime(time.created_utc_assumed, timeZone)} (assumed)`
            : "Time unavailable"}
        </dd>
        <dt>Location</dt>
        <dd>
          {formatStreetName(
            [location.location_text, location.borough]
              .filter(Boolean)
              .join(", ") || "Not provided",
          )}
          {location.coordinate_status === "missing" && " (not on the map)"}
        </dd>
        <dt>Road network</dt>
        <dd>{ROAD_ASSOCIATION[incident.road_association_status]}</dd>
        <dt>Report ID</dt>
        <dd>{incident.incident_id}</dd>
      </dl>

      <details>
        <summary>Source and time evidence</summary>
        <dl>
          <dt>Source</dt>
          <dd>{isSynthetic ? "Synthetic" : "Historical"}</dd>
          <dt>Dataset</dt>
          <dd>{source.dataset_id ?? "Not provided"}</dd>
          <dt>Record</dt>
          <dd>{source.record_id ?? "Not provided"}</dd>
          <dt>Snapshot</dt>
          <dd>{source.snapshot_id ?? "Not provided"}</dd>
          <dt>Original time</dt>
          <dd>{time.created_raw ?? "Not provided"}</dd>
          <dt>Assumed time zone</dt>
          <dd>America/New_York</dd>
          <dt>Created (UTC)</dt>
          <dd>{time.created_utc_assumed ?? "Not provided"}</dd>
          <dt>Available (UTC)</dt>
          <dd>{time.availability_utc_assumed}</dd>
        </dl>
        <p>
          {isSynthetic
            ? "These times belong to the made-up example."
            : "We assume that a report was available as soon as it was created. The real publication times are not verified."}
        </p>
      </details>

      <details>
        <summary>Safety rule evidence</summary>
        <dl>
          <dt>Matched rule</dt>
          <dd>{classification.rule_id ?? "No rule matched"}</dd>
          {classification.reason_code && (
            <>
              <dt>Reason</dt>
              <dd>{classification.reason_code}</dd>
            </>
          )}
          <dt>Rule score</dt>
          <dd>
            {classification.score?.value ?? "Not provided"}
            {classification.score?.calibrated === false &&
              " (uncalibrated rule estimate)"}
          </dd>
          <dt>Severity by rule</dt>
          <dd>{classification.severity ?? "Not provided"}</dd>
          <dt>Severity basis</dt>
          <dd>{classification.severity_basis ?? "Not provided"}</dd>
        </dl>
        {classification.warnings.length > 0 && (
          <ul>
            {classification.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
