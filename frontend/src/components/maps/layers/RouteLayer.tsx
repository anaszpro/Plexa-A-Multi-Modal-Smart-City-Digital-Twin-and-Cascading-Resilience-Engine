import type { Map as LeafletMap } from "leaflet";
import { useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { hasRoadWarning } from "@/services/routes/costs";
import type { RouteResponse } from "@/services/routes/schema";
import type { LayerVisibility, MapPoint } from "../types";
import EndpointPin from "./EndpointPin";
import RouteLines from "./RouteLines";
import RouteSign from "./RouteSign";

// Closer together than this, in pixels, the pins A and B would cover each other.
const MIN_PIN_DISTANCE = 32;
// From this zoom level on, the pins are always shown.
const PINS_FROM_ZOOM = 15;

interface RouteLayerProps {
  start: MapPoint | null;
  destination: MapPoint | null;
  routes: RouteResponse | null;
  name: string;
  layers: LayerVisibility;
  onOpen: () => void;
}

/** A route with its two ends and its warnings. From far away, one sign stands for all of it. */
export default function RouteLayer({
  start,
  destination,
  routes,
  name,
  layers,
  onOpen,
}: RouteLayerProps) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  if (start && destination && isTiny(map, zoom, start, destination)) {
    return (
      <RouteSign
        start={start}
        destination={destination}
        name={name}
        warning={layers.warnings && routes !== null && hasRoadWarning(routes)}
        onOpen={onOpen}
      />
    );
  }

  return (
    <>
      {routes?.route_found && (
        <RouteLines
          response={routes}
          linesVisible={layers.routes}
          warningsVisible={layers.warnings}
        />
      )}
      {start && <EndpointPin letter="A" point={start} />}
      {destination && <EndpointPin letter="B" point={destination} />}
    </>
  );
}

function isTiny(
  map: LeafletMap,
  zoom: number,
  start: MapPoint,
  destination: MapPoint,
) {
  const [a, b] = [start, destination].map(({ latitude, longitude }) =>
    map.project([latitude, longitude], zoom),
  );
  return zoom < PINS_FROM_ZOOM && a.distanceTo(b) < MIN_PIN_DISTANCE;
}
