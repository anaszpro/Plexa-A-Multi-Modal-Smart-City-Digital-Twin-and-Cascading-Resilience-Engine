import type { Map as LeafletMap } from "leaflet";
import type { Ref } from "react";
import type { RouteResponse } from "@/services/routes/schema";
import type { Incident } from "@/types/incident";

export interface MapPoint {
  latitude: number;
  longitude: number;
}

/** Which layers of the map the user wants to see. */
export interface LayerVisibility {
  streets: boolean;
  names: boolean;
  reports: boolean;
  warnings: boolean;
  routes: boolean;
}

export interface CityMapProps {
  /** Gives the map to the page, so that buttons outside the map can move it. */
  mapRef?: Ref<LeafletMap>;
  layers: LayerVisibility;

  incidents: Incident[];
  /** The report that is open. It is shown even if it is not one of the incidents above. */
  selectedIncident: Incident | null;
  onSelectIncident: (incidentId: string) => void;

  start: MapPoint | null;
  destination: MapPoint | null;
  routes: RouteResponse | null;
  /** On the map of the whole city, one sign with this name marks the route. */
  routeName: string;
  onOpenRoute: () => void;

  /** While the user picks a point, a click on the map goes to this function. */
  onPickPoint?: (point: MapPoint) => void;
}
