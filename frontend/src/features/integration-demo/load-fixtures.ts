import incidentFixtureJson from "./fixtures/cascading_incidents.synthetic.json";
import routeFixtureJson from "./fixtures/cascading_route.synthetic.json";
import { syntheticRouteFixtureSchema } from "@/services/routes/schema";
import { syntheticIncidentFixtureSchema } from "./synthetic-schema";

export function loadSyntheticIncidentFixture() {
  return syntheticIncidentFixtureSchema.parse(incidentFixtureJson);
}

export function loadSyntheticRouteFixture() {
  return syntheticRouteFixtureSchema.parse(routeFixtureJson);
}
