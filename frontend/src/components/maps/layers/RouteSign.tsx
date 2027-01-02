import { useState } from "react";
import { createPortal } from "react-dom";
import { divIcon } from "leaflet";
import { Marker } from "react-leaflet";
import PlatformIcon from "@/components/common/PlatformIcon";
import type { MapPoint } from "../types";
import styles from "../CityMap.module.css";

interface RouteSignProps {
  start: MapPoint;
  destination: MapPoint;
  name: string;
  warning: boolean;
  onOpen: () => void;
}

/** Marks a route on the map of the whole city. A click zooms to it. */
export default function RouteSign({
  start,
  destination,
  name,
  warning,
  onOpen,
}: RouteSignProps) {
  // Leaflet places this element on the map, and React puts a normal button into it.
  const [icon] = useState(() => {
    const element = document.createElement("div");
    return divIcon({ html: element, className: "", iconSize: [26, 26] });
  });

  return (
    <>
      <Marker
        position={[
          (start.latitude + destination.latitude) / 2,
          (start.longitude + destination.longitude) / 2,
        ]}
        icon={icon}
        interactive={false}
        keyboard={false}
      />
      {createPortal(
        <button
          type="button"
          className={`${styles.routeSign} ${warning ? styles.withWarning : ""}`}
          onClick={onOpen}
        >
          <PlatformIcon name="route" />
          <span>
            <span className="sr-only">Zoom to the route: </span>
            {name}
          </span>
        </button>,
        icon.options.html as HTMLElement,
      )}
    </>
  );
}
