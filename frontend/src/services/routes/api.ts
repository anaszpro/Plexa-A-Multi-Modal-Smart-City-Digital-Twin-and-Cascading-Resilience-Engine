import { requestJson } from "@/services/api-client";
import {
  endpointCandidatesResponseSchema,
  type RoadPoint,
  routeResponseSchema,
} from "./schema";

export type EndpointRole = "origin" | "destination";

/** The road points closest to a pin on the map, nearest first. This needs no scenario. */
export function fetchEndpointCandidates(
  latitude: number,
  longitude: number,
  role: EndpointRole,
  signal?: AbortSignal,
) {
  return requestJson("/endpoint-candidates", endpointCandidatesResponseSchema, {
    query: { latitude, longitude, role, limit: 5 },
    signal,
  });
}

interface RouteRequest {
  scenarioId: string;
  asOfUtc: string;
  origin: RoadPoint;
  destination: RoadPoint;
}

/** The shortest and the recommended route between two road points at a moment of a scenario. */
export function fetchRoute(
  { scenarioId, asOfUtc, origin, destination }: RouteRequest,
  signal?: AbortSignal,
) {
  const toNode = ({ node_id, node_level }: RoadPoint) => ({
    node_id,
    node_level,
  });

  return requestJson("/routes", routeResponseSchema, {
    body: {
      scenario: scenarioId,
      as_of_utc: asOfUtc,
      origin: toNode(origin),
      destination: toNode(destination),
    },
    signal,
  });
}
