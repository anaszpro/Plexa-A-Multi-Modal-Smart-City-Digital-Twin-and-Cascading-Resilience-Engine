import { useEffect } from "react";
import {
  AttributionControl,
  MapContainer,
  ScaleControl,
  useMap,
} from "react-leaflet";
import BaseMap from "./layers/BaseMap";
import IncidentMarkers from "./layers/IncidentMarkers";
import { CITY_BOUNDS, PAN_LIMITS } from "./places";
import PlaceNames from "./layers/PlaceNames";
import PointPicker from "./layers/PointPicker";
import RouteLayer from "./layers/RouteLayer";
import type { CityMapProps } from "./types";
import "leaflet/dist/leaflet.css";
import styles from "./CityMap.module.css";

/**
 * The map with all its layers. It fills the element around it, and it only draws
 * what it is given: loading data and planning routes happen on the page.
 */
export default function CityMap({
  mapRef,
  layers,
  incidents,
  selectedIncident,
  onSelectIncident,
  start,
  destination,
  routes,
  routeName,
  onOpenRoute,
  onPickPoint,
}: CityMapProps) {
  return (
    <div className={`${styles.frame} ${onPickPoint ? styles.picking : ""}`}>
      <MapContainer
        ref={mapRef}
        className={styles.map}
        bounds={CITY_BOUNDS}
        maxBounds={PAN_LIMITS}
        minZoom={9}
        maxZoom={19}
        zoomSnap={0.25}
        zoomControl={false}
        attributionControl={false}
      >
        <MapDescription
          text={
            onPickPoint
              ? "Choose a road point. Move the map with the arrow keys, then press Enter to pick the point under the crosshair."
              : "Map of New York City. Move it with the arrow keys, and zoom with plus and minus."
          }
        />
        <BaseMap streetsVisible={layers.streets} namesVisible={layers.names} />
        {layers.names && <PlaceNames />}

        {layers.reports && (
          <IncidentMarkers
            incidents={incidents}
            selectedIncident={selectedIncident}
            onSelect={onSelectIncident}
          />
        )}
        <RouteLayer
          start={start}
          destination={destination}
          routes={routes}
          name={routeName}
          layers={layers}
          onOpen={onOpenRoute}
        />
        {onPickPoint && <PointPicker onPick={onPickPoint} />}

        <ScaleControl position="bottomleft" imperial={false} />
        <AttributionControl position="bottomright" prefix={false} />
      </MapContainer>
    </div>
  );
}

/** Tells screen readers what the map is. Leaflet creates the element, so this comes after. */
function MapDescription({ text }: { text: string }) {
  const map = useMap();

  useEffect(() => {
    const element = map.getContainer();
    element.setAttribute("role", "region");
    element.setAttribute("aria-label", text);
  }, [map, text]);

  return null;
}
