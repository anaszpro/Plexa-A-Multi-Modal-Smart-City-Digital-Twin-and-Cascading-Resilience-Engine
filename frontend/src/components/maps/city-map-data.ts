import type { LatLngTuple } from "leaflet";

/*
 * The map of New York City that PLEXA draws itself. It is only a picture:
 * the backend calculates routes on its own road network, not on these lines.
 */
const CITY_MAP_FILE = "/data/nyc-map.json";

// The file stores whole numbers. 1 is a hundred-thousandth of a degree, about one metre.
const UNITS_PER_DEGREE = 100_000;

/** A line as [longitude, latitude, step, step, …]: each point is a step from the one before. */
type PackedLine = number[];
/** The outline of an area, followed by the outlines of its holes. */
type PackedArea = PackedLine[];

export interface PackedCityMap {
  water: PackedArea[];
  surroundings: PackedArea[];
  boroughs: PackedArea[];
  highways: PackedLine[];
  majorStreets: PackedLine[];
  streets: PackedLine[];
}

type Line = LatLngTuple[];
type Area = Line[];

export interface CityMapData {
  water: Area[];
  surroundings: Area[];
  boroughs: Area[];
  highways: Line[];
  majorStreets: Line[];
  streets: Line[];
}

/** Adds up the steps again, so every point is a normal map position. */
export function unpackLine(packed: PackedLine): Line {
  const line: Line = [];
  let longitude = 0;
  let latitude = 0;

  for (let index = 0; index < packed.length; index += 2) {
    longitude += packed[index];
    latitude += packed[index + 1];
    line.push([latitude / UNITS_PER_DEGREE, longitude / UNITS_PER_DEGREE]);
  }
  return line;
}

export function unpackCityMap(file: PackedCityMap): CityMapData {
  const unpackArea = (area: PackedArea) => area.map(unpackLine);

  return {
    water: file.water.map(unpackArea),
    surroundings: file.surroundings.map(unpackArea),
    boroughs: file.boroughs.map(unpackArea),
    highways: file.highways.map(unpackLine),
    majorStreets: file.majorStreets.map(unpackLine),
    streets: file.streets.map(unpackLine),
  };
}

let cityMap: Promise<CityMapData> | undefined;

/** Downloads the file once. Every later call gets the same map. */
export function loadCityMap() {
  cityMap ??= downloadCityMap().catch((error) => {
    cityMap = undefined; // The next call tries again.
    throw error;
  });
  return cityMap;
}

async function downloadCityMap() {
  const response = await fetch(CITY_MAP_FILE);
  if (!response.ok) {
    throw new Error(`${CITY_MAP_FILE} answered with ${response.status}.`);
  }
  return unpackCityMap((await response.json()) as PackedCityMap);
}
