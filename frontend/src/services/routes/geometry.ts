import type { FoundRoutes, RoadPoint, Route, RouteResponse } from "./schema";

type Position = [latitude: number, longitude: number];
type Street = Route["geometry"]["features"][number];

/** The lines of one street. The backend puts longitude first, Leaflet latitude. */
export function getStreetLines({ geometry }: Street): Position[][] {
  const lines =
    geometry.type === "LineString"
      ? [geometry.coordinates]
      : geometry.coordinates;

  return lines.map((line) =>
    line.map(([longitude, latitude]): Position => [latitude, longitude]),
  );
}

export function getRouteLines(route: Route) {
  return route.geometry.features.flatMap(getStreetLines);
}

/**
 * Two corners of a box for the map. It contains both points and both routes. Its middle is
 * always halfway between the points, so the map stays in place when a route changes.
 */
export function getRouteCorners(
  start: RoadPoint,
  destination: RoadPoint,
  response: RouteResponse | null,
): [Position, Position] {
  const latitude = (start.latitude + destination.latitude) / 2;
  const longitude = (start.longitude + destination.longitude) / 2;
  let height = Math.abs(start.latitude - latitude);
  let width = Math.abs(start.longitude - longitude);

  if (response?.route_found) {
    const { shortest, recommended } = response.routes;
    for (const line of [shortest, recommended].flatMap(getRouteLines)) {
      for (const position of line) {
        height = Math.max(height, Math.abs(position[0] - latitude));
        width = Math.max(width, Math.abs(position[1] - longitude));
      }
    }
  }

  return [
    [latitude - height, longitude - width],
    [latitude + height, longitude + width],
  ];
}

interface RoadWarning {
  id: string;
  street: string;
  position: Position;
}

/** One warning for each street with a linked report, placed in the middle of the street. */
export function findRoadWarnings({ routes }: FoundRoutes): RoadWarning[] {
  const streets = [routes.shortest, routes.recommended].flatMap(
    ({ geometry }) => geometry.features,
  );
  const warnings = new Map<string, RoadWarning>();

  for (const street of streets) {
    const {
      has_safety_warning,
      lion_segment_id,
      street: name,
    } = street.properties;
    if (!has_safety_warning) continue;

    // Both routes can use the same street. The Map keeps one warning for it.
    warnings.set(lion_segment_id, {
      id: lion_segment_id,
      street: name,
      position: findMiddle(getStreetLines(street)[0]),
    });
  }
  return [...warnings.values()];
}

function findMiddle(line: Position[]): Position {
  const index = Math.floor((line.length - 1) / 2);
  const [latitude, longitude] = line[index];
  const [nextLatitude, nextLongitude] = line[index + 1];
  return [(latitude + nextLatitude) / 2, (longitude + nextLongitude) / 2];
}
