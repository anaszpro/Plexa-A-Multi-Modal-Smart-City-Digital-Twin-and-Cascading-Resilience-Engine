import { memo } from "react";
import { CircleMarker, Tooltip } from "react-leaflet";
import { describeClassification } from "@/services/incidents/classification";
import type { Incident } from "@/types/incident";

interface IncidentMarkersProps {
  incidents: Incident[];
  selectedIncident: Incident | null;
  onSelect: (incidentId: string) => void;
}

/** One circle for each report with a location. React only redraws them when the reports change. */
export default memo(function IncidentMarkers({
  incidents,
  selectedIncident,
  onSelect,
}: IncidentMarkersProps) {
  const shown =
    selectedIncident && !incidents.includes(selectedIncident)
      ? [...incidents, selectedIncident]
      : incidents;

  return shown.map((incident) => {
    const { incident_id, location, complaint_type, classification } = incident;
    const { latitude, longitude } = location;
    if (latitude === null || longitude === null) return null;

    const { category, label } = describeClassification(classification);
    const selected = incident === selectedIncident;

    return (
      <CircleMarker
        key={incident_id}
        center={[latitude, longitude]}
        radius={selected ? 10 : 6}
        pathOptions={{
          color: selected ? "var(--color-text)" : "var(--color-surface)",
          weight: selected ? 3 : 1.5,
          fillColor: `var(--color-map-${category})`,
          fillOpacity: 0.95,
        }}
        eventHandlers={{ click: () => onSelect(incident_id) }}
      >
        <Tooltip direction="top" offset={[0, -6]}>
          <strong>{complaint_type ?? "Unknown complaint type"}</strong>
          <br />
          {label} · Unverified
        </Tooltip>
      </CircleMarker>
    );
  });
});
