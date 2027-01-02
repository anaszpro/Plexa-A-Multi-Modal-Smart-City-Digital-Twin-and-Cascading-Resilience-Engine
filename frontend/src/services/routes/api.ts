import { requestJson } from "@/services/api-client";
import {
  endpointCandidatesResponseSchema,
  routeRequestSchema,
  routeResponseSchema,
} from "./schema";

/** The road points closest to a pin on the map, nearest first. */
export function fetchEndpointCandidates(
  latitude: number,
  longitude: number,
  role: "origin" | "destination",
  signal?: AbortSignal,
) {
  return requestJson("/endpoint-candidates", endpointCandidatesResponseSchema, {
    query: { latitude, longitude, role, limit: 5 },
    signal,
  });
}

interface IdaRouteInput {
  as_of_utc: string;
  origin: {
    node_id: string;
    node_level: string;
  };
  destination: {
    node_id: string;
    node_level: string;
  };
}

/** The shortest and the recommended route between two road points at a replay hour. */
export async function fetchIdaRoute(
  request: IdaRouteInput,
  signal?: AbortSignal,
) {
  const body = routeRequestSchema.parse({ scenario: "ida", ...request });
  return requestJson("/routes", routeResponseSchema, { body, signal });
}
