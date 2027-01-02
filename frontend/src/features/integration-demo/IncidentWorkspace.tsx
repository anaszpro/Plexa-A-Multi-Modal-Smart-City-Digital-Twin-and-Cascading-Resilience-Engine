"use client";

import type { Map as LeafletMap } from "leaflet";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CityMapLoader from "@/components/maps/CityMapLoader";
import MapLegend from "@/components/maps/controls/MapLegend";
import { useMapView } from "@/components/maps/useMapView";
import IncidentDetails from "@/features/route-intelligence/components/evidence/IncidentDetails";
import IncidentList from "@/features/route-intelligence/components/evidence/IncidentList";
import RouteComparison from "@/features/route-intelligence/components/comparison/RouteComparison";
import { describeClassification } from "@/services/incidents/classification";
import { getLinkedReportIds } from "@/services/routes/costs";
import { getRouteCorners } from "@/services/routes/geometry";
import type { RouteResponse } from "@/services/routes/schema";
import type { SyntheticFixture } from "./load-fixtures";
import styles from "./IncidentWorkspace.module.css";

const ALL_LAYERS = {
  streets: true,
  names: true,
  reports: true,
  warnings: true,
  routes: true,
};

interface IncidentWorkspaceProps {
  fixture: SyntheticFixture;
  response: RouteResponse;
}

/** Shows the made-up example with the same map, list, details and comparison as the real page. */
export default function IncidentWorkspace({
  fixture,
  response,
}: IncidentWorkspaceProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const incidents = fixture.incidents.filter((incident) => {
    const { incident_id, complaint_type, descriptor, location } = incident;
    const text = [
      incident_id,
      complaint_type,
      descriptor,
      location.location_text,
      location.borough,
    ]
      .join(" ")
      .toLowerCase();
    const sameCategory =
      category === "all" ||
      category === describeClassification(incident.classification).category;

    return sameCategory && text.includes(search.trim().toLowerCase());
  });
  const selected = incidents.find(
    ({ incident_id }) => incident_id === selectedId,
  );

  const [map, setMap] = useState<LeafletMap | null>(null);
  const mapBoxRef = useRef<HTMLDivElement>(null);
  const view = useMapView(map, mapBoxRef);
  const showRoutes = () =>
    view.showRoute(
      getRouteCorners(response.origin, response.destination, response),
    );
  const showStart = useEffectEvent(showRoutes);
  useEffect(() => showStart(), [map]);

  function showLinkedReport() {
    setSearch("");
    setCategory("all");
    setSelectedId(getLinkedReportIds(response)[0]);
  }

  return (
    <div className={styles.workspace}>
      <Card as="section" className={styles.panel}>
        <h2>Incident reports</h2>
        <label>
          Search reports
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Safety classification
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="all">All reports</option>
            <option value="flood">Flood-rule matches</option>
            <option value="blockage">Road-blockage-rule matches</option>
            <option value="other">Outside current safety rules</option>
          </select>
        </label>
        <p role="status">
          Showing {incidents.length} of {fixture.incidents.length} made-up
          reports.
        </p>
        <IncidentList
          label="Incident reports"
          incidents={incidents}
          timeZone={fixture.display_timezone}
          onSelect={setSelectedId}
        />
      </Card>

      <Card as="section" className={styles.panel}>
        <div className={styles.mapTitle}>
          <h2>City map</h2>
          <Button variant="secondary" onClick={showRoutes}>
            Show the routes
          </Button>
        </div>
        <div ref={mapBoxRef} className={styles.map}>
          <CityMapLoader
            mapRef={setMap}
            layers={ALL_LAYERS}
            incidents={incidents}
            selectedIncident={selected ?? null}
            onSelectIncident={setSelectedId}
            start={response.origin}
            destination={response.destination}
            routes={response}
            routeName="Made-up route"
            onOpenRoute={showRoutes}
          />
        </div>
        <MapLegend
          layers={ALL_LAYERS}
          reportsShown
          routesShown={response.route_found}
          twoRoutes={response.changed_from_shortest}
          warningsShown
        />
      </Card>

      <div className={styles.side}>
        <Card as="section" className={styles.panel}>
          <h2>{selected?.complaint_type ?? "Report details"}</h2>
          {selected ? (
            <IncidentDetails
              incident={selected}
              timeZone={fixture.display_timezone}
            />
          ) : (
            <p>Select a report in the list or on the map.</p>
          )}
        </Card>
        <Card as="section" className={styles.panel}>
          <h2>Route comparison</h2>
          {response.route_found && (
            <RouteComparison
              response={response}
              onShowRoute={showRoutes}
              onShowReports={showLinkedReport}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
