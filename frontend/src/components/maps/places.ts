import type { LatLngBoundsLiteral, LatLngTuple } from "leaflet";

/** The area that "show the whole city" fits on the screen: south-west and north-east corner. */
export const CITY_BOUNDS: LatLngBoundsLiteral = [
  [40.49, -74.26],
  [40.92, -73.69],
];

/** How far the map can be moved. */
export const PAN_LIMITS: LatLngBoundsLiteral = [
  [39.6, -76],
  [41.8, -71.9],
];

interface Borough {
  name: string;
  /** Where the name stands on the map. */
  labelAt: LatLngTuple;
  bounds: LatLngBoundsLiteral;
}

export const BOROUGHS: Borough[] = [
  {
    name: "Manhattan",
    labelAt: [40.777, -73.973],
    bounds: [
      [40.683, -74.048],
      [40.879, -73.907],
    ],
  },
  {
    name: "Bronx",
    labelAt: [40.855, -73.866],
    bounds: [
      [40.785, -73.934],
      [40.916, -73.765],
    ],
  },
  {
    name: "Brooklyn",
    labelAt: [40.683, -73.94],
    bounds: [
      [40.57, -74.042],
      [40.739, -73.833],
    ],
  },
  {
    name: "Queens",
    labelAt: [40.725, -73.797],
    bounds: [
      [40.542, -73.963],
      [40.801, -73.7],
    ],
  },
  {
    name: "Staten Island",
    labelAt: [40.583, -74.155],
    bounds: [
      [40.496, -74.256],
      [40.649, -74.049],
    ],
  },
];

interface SurroundingPlace {
  name: string;
  labelAt: LatLngTuple;
  /** From further away the name would stand on top of another one. */
  fromZoom: number;
}

export const SURROUNDING_PLACES: SurroundingPlace[] = [
  { name: "Hudson River", labelAt: [40.762, -74.029], fromZoom: 10.5 },
  { name: "East River", labelAt: [40.784, -73.951], fromZoom: 12 },
  { name: "Upper New York Bay", labelAt: [40.65, -74.06], fromZoom: 10.5 },
  { name: "Jamaica Bay", labelAt: [40.596, -73.843], fromZoom: 10.5 },
  { name: "New Jersey", labelAt: [40.79, -74.129], fromZoom: 9 },
  { name: "Nassau County", labelAt: [40.76, -73.671], fromZoom: 10.5 },
  { name: "Westchester", labelAt: [40.94, -73.823], fromZoom: 10 },
];
