"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CityMapProps } from "./types";

const CityMap = dynamic<CityMapProps>(() => import("./CityMap"), {
  ssr: false,
  loading: () => (
    <div className="map-placeholder" role="status">
      <p>Loading city map…</p>
    </div>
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
