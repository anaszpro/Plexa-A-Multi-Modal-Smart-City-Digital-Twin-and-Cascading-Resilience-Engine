import { loadSyntheticExample } from "@/features/integration-demo/load-fixtures";
import { FEATURED_SCENARIO } from "@/features/scenarios/scenarios";
import type { BackendHealth } from "@/services/health/schema";
import type {
  ApiIncident,
  ApiIncidentPage,
} from "@/services/incidents/api-schema";
import type {
  FoundRoutes,
  RoadPoint,
  Route,
  RouteResponse,
} from "@/services/routes/schema";

/**
 * Made-up answers in the format of the real backend. They start from the two example files
 * that belong to the contract between backend and frontend. Their numbers are small and
 * round, so nobody can take them for results of the replay.
 */
const { fixture, response: example } = loadSyntheticExample();
if (!example.route_found) throw new Error("The example needs two routes.");

const HOUR_MS = 60 * 60 * 1000;
const { replay, examples } = FEATURED_SCENARIO;
const [warningExample, trafficExample] = examples;

/** 1 for the first hour of the replay, 23 for the hour it opens with. */
export function getReplayHour(asOfUtc: string) {
  return (Date.parse(asOfUtc) - Date.parse(replay.startUtc)) / HOUR_MS + 1;
}

// ---------------------------------------------------------------- Health check

export function getHealth(missingData: string[]): BackendHealth {
  const state = missingData.length > 0 ? "assets_unavailable" : "ready";
  return { scenarios: { ida: { state, missing_assets: missingData } } };
}

// --------------------------------------------------------------------- Reports

const REPORTS_PER_HOUR = 10;
const KINDS = ["flood", "road_blockage", null];

/** The report behind the road warning. The list of the newest reports leaves it out. */
const linkedReport: ApiIncident = {
  ...fixture.incidents[0],
  source: { ...fixture.incidents[0].source, kind: "historical" },
  road_association_status: "matched",
};

function makeReport(number: number): ApiIncident {
  const hours = number / REPORTS_PER_HOUR - 1;
  const time = new Date(Date.parse(replay.startUtc) + hours * HOUR_MS);
  const hazard = KINDS[number % KINDS.length];
  const hasLocation = number % 50 !== 0;

  return {
    ...linkedReport,
    incident_id: `made-up:${number}`,
    complaint_type: `Made-up report ${number}`,
    location: {
      ...linkedReport.location,
      latitude: hasLocation ? 40.58 + (number % 17) * 0.015 : null,
      longitude: hasLocation ? -74 + (number % 13) * 0.015 : null,
      coordinate_status: hasLocation ? "provided" : "missing",
    },
    time: {
      ...linkedReport.time,
      created_utc_assumed: time.toISOString(),
      availability_utc_assumed: time.toISOString(),
    },
    classification: {
      ...linkedReport.classification,
      status: hazard ? "ok" : "skipped",
      hazard_type: hazard,
      rule_id: hazard && "MADE-UP-RULE",
    },
    road_association_status: "not_available",
  };
}

/** Ten new reports in every hour, the newest one first. Hour 23 has 230 of them. */
export function getReportPage(query: URLSearchParams): ApiIncidentPage {
  const asOfUtc = query.get("as_of_utc") ?? "";
  const offset = Number(query.get("offset"));
  const limit = Number(query.get("limit"));
  const wantedId = query.get("incident_id");

  const count = getReplayHour(asOfUtc) * REPORTS_PER_HOUR;
  const newestFirst = Array.from({ length: count }, (_, i) => count - i);
  const all = wantedId
    ? [linkedReport].filter(({ incident_id }) => incident_id === wantedId)
    : newestFirst.map(makeReport);
  const end = offset + limit;

  return {
    schema_id: "plexa.incidents.response.v0.1.0",
    scenario_id: FEATURED_SCENARIO.id,
    as_of_utc: asOfUtc,
    display_timezone: replay.timeZone,
    pagination: {
      offset,
      limit,
      total: all.length,
      next_offset: end < all.length ? end : null,
    },
    incidents: all.slice(offset, end),
  };
}

// ---------------------------------------------------------------------- Routes

type Street = Route["geometry"]["features"][number]["properties"];

function changeStreets(route: Route, changes: Partial<Street>): Route {
  const features = route.geometry.features.map((street) => ({
    ...street,
    properties: { ...street.properties, ...changes },
  }));
  return { ...route, geometry: { ...route.geometry, features } };
}

const NO_PENALTIES = { traffic: 0, missing_traffic: 0, road_warning: 0 };

/** 100 m with a road warning, and a way around it of 125 m. Costs: 275.0 and 143.8. */
const warned: FoundRoutes["routes"] = example.routes;

/** The same street without a warning. Cost: 100.0. */
const quietStreet: Route = {
  ...changeStreets(warned.shortest, { has_safety_warning: false }),
  routing_cost_m: 100,
  penalties_m: NO_PENALTIES,
  safety_warnings: [],
};

/** A lot of traffic on the direct street, and little on the way around. Costs: 130.0 and 127.5. */
const busy: FoundRoutes["routes"] = {
  shortest: {
    ...changeStreets(quietStreet, { estimated_vehicles_per_hour: 600 }),
    routing_cost_m: 130,
    penalties_m: { ...NO_PENALTIES, traffic: 30 },
  },
  recommended: {
    ...changeStreets(warned.recommended, { estimated_vehicles_per_hour: 40 }),
    routing_cost_m: 127.5,
    penalties_m: { ...NO_PENALTIES, traffic: 2.5 },
    traffic_coverage: { covered_distance_m: 125, percent: 100 },
  },
};

/** All routes leave the start on the same street, as the routes of an example often do. */
const sharedStreet: Street = {
  lion_segment_id: "MADE-UP-SHARED",
  street: "Made-up Shared Street",
  distance_m: 40,
  estimated_vehicles_per_hour: 0,
  climate_flood_report_score: 0.001,
  climate_alert: false,
  has_safety_warning: false,
};

/** Splits the first street of a route, so that it begins with the shared one. */
function addSharedStreet(route: Route): Route {
  const [first, ...others] = route.geometry.features;
  const rest = first.properties.distance_m - sharedStreet.distance_m;
  const features = [
    { ...first, properties: sharedStreet },
    { ...first, properties: { ...first.properties, distance_m: rest } },
    ...others,
  ];
  return { ...route, geometry: { ...route.geometry, features } };
}

/** Draws a route between two road points: almost straight, or around a corner. */
function drawBetween(
  directRoute: Route,
  start: RoadPoint,
  end: RoadPoint,
): Route {
  const route = addSharedStreet(directRoute);
  const a: [number, number] = [start.longitude, start.latitude];
  const b: [number, number] = [end.longitude, end.latitude];
  const corner: [number, number] = [a[0], b[1]];
  const turn: [number, number] = [a[0], a[1] + (b[1] - a[1]) * 0.4];
  const { features } = route.geometry;
  const corners = features.length === 2 ? [a, turn, b] : [a, turn, corner, b];

  return {
    ...route,
    geometry: {
      ...route.geometry,
      features: features.map((street, index) => ({
        ...street,
        geometry: {
          type: "LineString",
          coordinates: corners.slice(index, index + 2),
        },
      })),
    },
  };
}

/** The first example gets a road warning at hour 23, the second one has traffic estimates. */
function chooseRoutes(hour: number, origin: RoadPoint): FoundRoutes["routes"] {
  if (origin.node_id === trafficExample.origin.node_id) return busy;
  if (
    origin.node_id === warningExample.origin.node_id &&
    hour >= (warningExample.warningHour ?? Infinity)
  ) {
    return warned;
  }
  return { shortest: quietStreet, recommended: quietStreet };
}

export function compareRoutes(
  asOfUtc: string,
  origin: RoadPoint,
  destination: RoadPoint,
  routeExists: boolean,
): RouteResponse {
  const hour = getReplayHour(asOfUtc);
  const answer = {
    ...example,
    as_of_utc: asOfUtc,
    target_start_utc: asOfUtc,
    target_end_utc: new Date(Date.parse(asOfUtc) + HOUR_MS).toISOString(),
    origin,
    destination,
  };
  if (!routeExists) {
    return {
      ...answer,
      route_found: false,
      changed_from_shortest: false,
      routes: { shortest: null, recommended: null },
    };
  }

  const { shortest, recommended } = chooseRoutes(hour, origin);
  return {
    ...answer,
    route_found: true,
    changed_from_shortest: shortest !== recommended,
    routes: {
      shortest: drawBetween(shortest, origin, destination),
      recommended: drawBetween(recommended, origin, destination),
    },
  };
}
