import { divIcon } from "leaflet";
import { Marker } from "react-leaflet";
import type { MapPoint } from "../types";
import styles from "../CityMap.module.css";

const ICONS = {
  A: divIcon({ html: "A", className: styles.pin, iconSize: [24, 24] }),
  B: divIcon({ html: "B", className: styles.pin, iconSize: [24, 24] }),
};

interface EndpointPinProps {
  letter: "A" | "B";
  point: MapPoint;
}

/** A is the start of a route, B the destination. */
export default function EndpointPin({ letter, point }: EndpointPinProps) {
  return (
    <Marker
      position={[point.latitude, point.longitude]}
      icon={ICONS[letter]}
      interactive={false}
      keyboard={false}
    />
  );
}
