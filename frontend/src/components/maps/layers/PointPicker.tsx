import { useEffect } from "react";
import { useMapEvents } from "react-leaflet";
import type { MapPoint } from "../types";

interface PointPickerProps {
  onPick: (point: MapPoint) => void;
}

/** Lets the user choose a point: with a click, or with the arrow keys and Enter. */
export default function PointPicker({ onPick }: PointPickerProps) {
  const map = useMapEvents({
    click({ latlng }) {
      onPick({ latitude: latlng.lat, longitude: latlng.lng });
    },
    keydown({ originalEvent }) {
      const onMap = originalEvent.target === map.getContainer(); // not on a link
      if (originalEvent.key !== "Enter" || !onMap) return;
      originalEvent.preventDefault();
      const center = map.getCenter(); // the crosshair, see CityMap.module.css
      onPick({ latitude: center.lat, longitude: center.lng });
    },
  });

  // The map takes the keyboard focus, so that the arrow keys work at once.
  useEffect(() => map.getContainer().focus(), [map]);

  return null;
}
