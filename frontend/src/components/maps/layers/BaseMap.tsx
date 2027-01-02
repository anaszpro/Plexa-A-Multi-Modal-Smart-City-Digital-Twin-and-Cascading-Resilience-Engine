import { memo, useEffect, useState } from "react";
import { canvas } from "leaflet";
import {
  Pane,
  Polygon,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { type CityMapData, loadCityMap } from "../city-map-data";
import { PANE_ORDER } from "./map-panes";
import styles from "../CityMap.module.css";

const CITY_MAP_CREDIT =
  '<a href="https://www.nyc.gov/site/planning/data-maps/open-data.page">NYC Digital City Map</a> · ' +
  '<a href="https://github.com/giswqs/geodemo">Streets (2015)</a> · ' +
  '<a href="https://github.com/dwillis/nyc-maps">Boroughs</a> · Not for navigation';
const OPEN_STREET_MAP_CREDIT =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// Close up, OpenStreetMap adds buildings and street names. It needs the internet;
// without it, the drawn streets stay visible.
const OPEN_STREET_MAP_FROM_ZOOM = 15;

interface BaseMapProps {
  streetsVisible: boolean;
  namesVisible: boolean;
}

/**
 * The city below all other layers: water, land, streets and highways.
 * "memo" keeps the drawing while reports and routes on top of it change.
 */
export default memo(function BaseMap({
  streetsVisible,
  namesVisible,
}: BaseMapProps) {
  const [city, setCity] = useState<CityMapData | null>(null);
  const [cityFailed, setCityFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadCityMap().then(
      (loaded) => !cancelled && setCity(loaded),
      () => !cancelled && setCityFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Pane name="city" style={{ zIndex: PANE_ORDER.city }}>
      {city && <DrawnCity city={city} streetsVisible={streetsVisible} />}
      {((streetsVisible && namesVisible) || cityFailed) && (
        <TileLayer
          // A layer keeps its first zoom limits. The key makes a new one with other limits.
          key={cityFailed ? "instead of the drawn city" : "close up"}
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={OPEN_STREET_MAP_CREDIT}
          className={styles.openStreetMap}
          zIndex={200} // above the drawn city, which has 100 in Leaflet's own styles
          opacity={0.5}
          minZoom={cityFailed ? undefined : OPEN_STREET_MAP_FROM_ZOOM}
          maxZoom={19}
        />
      )}
    </Pane>
  );
});

interface DrawnCityProps {
  city: CityMapData;
  streetsVisible: boolean;
}

/** One canvas for the whole city. About 20,000 lines would be too slow as single elements. */
function DrawnCity({ city, streetsVisible }: DrawnCityProps) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => Math.round(map.getZoom()));
  useMapEvents({ zoomend: () => setZoom(Math.round(map.getZoom())) });

  const [colors] = useState(readMapColors);
  const [renderer] = useState(() => canvas({ pane: "city", padding: 0.3 }));
  const shared = { renderer, interactive: false };

  const area = (fillColor: string, color?: string) => ({
    fillColor,
    fillOpacity: 1,
    color,
    weight: color ? 0.8 : 0,
  });
  const line = (color: string, weight: number) => ({
    color,
    weight,
    stroke: streetsVisible,
  });

  return (
    <>
      <Polygon
        {...shared}
        positions={city.water}
        pathOptions={area(colors.water)}
        attribution={CITY_MAP_CREDIT}
      />
      <Polygon
        {...shared}
        positions={city.surroundings}
        pathOptions={area(colors.surroundings, colors.surroundingsBorder)}
      />
      <Polygon
        {...shared}
        positions={city.boroughs}
        pathOptions={area(colors.land, colors.border)}
      />
      <Polyline
        {...shared}
        positions={city.streets}
        pathOptions={line(colors.street, lineWidth(zoom, 35, 0.48, 1.3))}
      />
      {/* Larger roads are drawn twice: first a light edge, then the line itself. */}
      <Polyline
        {...shared}
        positions={city.majorStreets}
        pathOptions={line(colors.roadEdge, lineWidth(zoom, 100, 1.4, 5))}
      />
      <Polyline
        {...shared}
        positions={city.majorStreets}
        pathOptions={line(colors.majorStreet, lineWidth(zoom, 48, 0.62, 1.65))}
      />
      <Polyline
        {...shared}
        positions={city.highways}
        pathOptions={line(colors.roadEdge, lineWidth(zoom, 150, 2.3, 7))}
      />
      <Polyline
        {...shared}
        positions={city.highways}
        pathOptions={line(colors.highway, lineWidth(zoom, 75, 1.06, 2.6))}
      />
    </>
  );
}

const METRES_PER_PIXEL_AT_ZOOM_0 = 156_543;

/** Lines get wider as the map comes closer, but only between two limits in pixels. */
function lineWidth(zoom: number, metres: number, min: number, max: number) {
  const pixels = (metres * 2 ** zoom) / METRES_PER_PIXEL_AT_ZOOM_0;
  return Math.min(max, Math.max(min, pixels));
}

/** A canvas cannot use CSS variables, so the colours are read from tokens.css here. */
function readMapColors() {
  const tokens = getComputedStyle(document.documentElement);
  const read = (name: string) => tokens.getPropertyValue(name).trim();

  return {
    water: read("--color-map-water"),
    land: read("--color-map-land"),
    border: read("--color-map-border"),
    surroundings: read("--color-map-surroundings"),
    surroundingsBorder: read("--color-map-surroundings-border"),
    street: read("--color-map-street"),
    majorStreet: read("--color-map-major-street"),
    highway: read("--color-map-highway"),
    roadEdge: read("--color-map-road-edge"),
  };
}
