import { useState } from "react";
import { divIcon } from "leaflet";
import { Marker, Pane, useMap, useMapEvents } from "react-leaflet";
import { PANE_ORDER } from "./map-panes";
import { BOROUGHS, SURROUNDING_PLACES } from "../places";
import styles from "../CityMap.module.css";

// Closer than this, OpenStreetMap shows its own names.
const LAST_ZOOM = 14.25;
const LAST_ZOOM_FOR_SURROUNDINGS = 13;

function nameIcon(name: string, className: string) {
  return divIcon({
    html: `<span>${name}</span>`,
    className,
    iconSize: undefined, // the text decides the size
  });
}

const boroughNames = BOROUGHS.map(({ name, labelAt }) => ({
  name,
  labelAt,
  fromZoom: 0,
  toZoom: LAST_ZOOM,
  icon: nameIcon(name, styles.boroughName),
}));

const surroundingNames = SURROUNDING_PLACES.map(
  ({ name, labelAt, fromZoom }) => ({
    name,
    labelAt,
    fromZoom,
    toZoom: LAST_ZOOM_FOR_SURROUNDINGS,
    icon: nameIcon(name, styles.surroundingName),
  }),
);

/** The names of the boroughs, and of the waters and places around the city. */
export default function PlaceNames() {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  return (
    <Pane name="names" style={{ zIndex: PANE_ORDER.names }}>
      {[...surroundingNames, ...boroughNames]
        .filter(({ fromZoom, toZoom }) => zoom >= fromZoom && zoom <= toZoom)
        .map(({ name, labelAt, icon }) => (
          <Marker
            key={name}
            position={labelAt}
            icon={icon}
            interactive={false}
            keyboard={false}
          />
        ))}
    </Pane>
  );
}
