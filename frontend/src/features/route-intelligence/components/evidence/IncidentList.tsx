import { describeClassification } from "@/services/incidents/classification";
import { formatStreetName } from "@/services/routes/street-names";
import type { Incident } from "@/types/incident";
import { formatReportTime } from "../../format";
import styles from "./IncidentList.module.css";

interface IncidentListProps {
  /** Names the list for screen readers. */
  label: string;
  incidents: Incident[];
  timeZone: string;
  onSelect: (incidentId: string) => void;
}

/** The reports as a list of buttons. Each one opens the details of its report. */
export default function IncidentList({
  label,
  incidents,
  timeZone,
  onSelect,
}: IncidentListProps) {
  return (
    <ul className={styles.list} aria-label={label}>
      {incidents.map((incident) => {
        const { incident_id, location, time, classification } = incident;
        const kind = describeClassification(classification);

        return (
          <li key={incident_id}>
            <button type="button" onClick={() => onSelect(incident_id)}>
              <i
                style={{ background: `var(--color-map-${kind.category})` }}
                aria-hidden="true"
              />
              <span className={styles.text}>
                <span className={styles.title}>
                  <strong>
                    {incident.complaint_type ?? "Unknown complaint type"}
                  </strong>
                  <small>
                    {time.created_utc_assumed
                      ? formatReportTime(time.created_utc_assumed, timeZone)
                      : "Time unavailable"}
                  </small>
                </span>
                {incident.descriptor && <span>{incident.descriptor}</span>}
                <span>
                  {formatStreetName(
                    location.location_text ||
                      location.borough ||
                      "Location not provided",
                  )}
                  {location.coordinate_status === "missing" && " · not on map"}
                </span>
                <small>{kind.label} · Unverified</small>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
