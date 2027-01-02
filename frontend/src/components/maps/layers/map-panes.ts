/*
 * Leaflet draws the map in layers, called panes. A higher number lies on top.
 * Leaflet's own numbers: 400 for circles such as reports, 600 for pins, 650 for tooltips.
 */
export const PANE_ORDER = {
  city: 150,
  shortestRoute: 380,
  recommendedRoute: 390,
  names: 420,
} as const;
