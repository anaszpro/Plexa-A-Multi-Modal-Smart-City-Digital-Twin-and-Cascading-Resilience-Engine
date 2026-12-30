import type { Route } from "next";
import { ROUTES } from "@/config/navigation";
import type { RoadPoint } from "@/services/routes/schema";

/** The hours that can be replayed. */
export interface Replay {
  /** The moment at which hour 1 begins. */
  startUtc: string;
  hours: number;
  /** The hour that is shown first. */
  openingHour: number;
  timeZone: string;
}

/** A road point with the name that the route planner shows. */
export interface RouteEndpoint extends RoadPoint {
  label: string;
}

/** A prepared route for demonstrations. The backend calculates it like any other route. */
export interface ExampleRoute {
  name: string;
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  /** The first hour with a road warning on this route. */
  warningHour: number;
}

export interface Scenario {
  /** Also the last part of the address, and the name of the scenario in the backend. */
  id: string;
  name: string;
  place: string;
  year: string;
  dates: string;
  kind: string;
  href: Route;
  replay: Replay;
  example: ExampleRoute;
}

const hurricaneIda: Scenario = {
  id: "ida",
  name: "Hurricane Ida",
  place: "New York City",
  year: "2021",
  dates: "Sep 1–2, 2021",
  kind: "Historical replay",
  href: ROUTES.idaReplay,
  replay: {
    startUtc: "2021-09-01T04:00:00Z", // midnight in New York
    hours: 48,
    openingHour: 23,
    timeZone: "America/New_York",
  },
  example: {
    name: "Church Avenue, Brooklyn",
    origin: {
      node_id: "0018022",
      node_level: "M",
      latitude: 40.644376,
      longitude: -73.971798,
      label: "East 8 Street",
    },
    destination: {
      node_id: "9033797",
      node_level: "M",
      latitude: 40.648775,
      longitude: -73.969985,
      label: "Caton Avenue",
    },
    warningHour: 23,
  },
};

/** Scenarios a user can open. PLEXA is the product; a scenario is one demonstration of it. */
export const SCENARIOS = [hurricaneIda];

/** The scenario shown on the Overview page. */
export const FEATURED_SCENARIO = hurricaneIda;

export function findScenario(id: string | null) {
  return SCENARIOS.find((scenario) => scenario.id === id) ?? null;
}
