"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CityMapProps } from "./types";
import styles from "./CityMap.module.css";

// Leaflet only runs in a browser, so the server leaves the map out ("ssr: false").
// Pages without a map do not download it at all.
const CityMap = dynamic<CityMapProps>(() => import("./CityMap"), {
  ssr: false,
  loading: () => (
    <p className={styles.loading} role="status">
      Loading the city map…
    </p>
  ),
});

export default function CityMapLoader(props: CityMapProps) {
  /*
   * When the user opens another page, Next.js hides this one and keeps its state.
   * Leaflet cannot be hidden: its map is destroyed. This cleanup runs at that moment
   * and changes the key, so React builds a new map when the user comes back.
   */
  const [mapKey, setMapKey] = useState(0);
  useEffect(() => () => setMapKey((key) => key + 1), []);

  return <CityMap key={mapKey} {...props} />;
}
