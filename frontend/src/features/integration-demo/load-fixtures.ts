import type { z } from "zod";
import {
  type RouteResponse,
  syntheticRouteFixtureSchema,
} from "@/services/routes/schema";
import incidentFixtureJson from "./fixtures/cascading_incidents.synthetic.json";
import routeFixtureJson from "./fixtures/cascading_route.synthetic.json";
import { syntheticIncidentFixtureSchema } from "./synthetic-schema";

export type SyntheticFixture = z.infer<typeof syntheticIncidentFixtureSchema>;

/** The made-up reports and the made-up route, after checking that they fit together. */
export function loadSyntheticExample() {
  const fixture = syntheticIncidentFixtureSchema.parse(incidentFixtureJson);
  const { response } = syntheticRouteFixtureSchema.parse(routeFixtureJson);
  checkSameMoment(fixture, response);
  checkWarnings(fixture, response);
  return { fixture, response };
}

function checkSameMoment(fixture: SyntheticFixture, response: RouteResponse) {
  const sameScenario = fixture.scenario_id === response.scenario_id;
  const sameClock =
    Date.parse(fixture.as_of_utc) === Date.parse(response.as_of_utc);

  if (!sameScenario || !sameClock) {
    throw new Error(
      "Incident and route fixtures must share the same scenario and clock.",
    );
  }
}

/** Every road warning must belong to a report of the fixture, with the same rule. */
function checkWarnings(fixture: SyntheticFixture, response: RouteResponse) {
  if (!response.route_found) return;
  const { shortest, recommended } = response.routes;

  for (const warning of [shortest, recommended].flatMap(
    (route) => route.safety_warnings,
  )) {
    const incident = fixture.incidents.find(
      ({ incident_id }) => incident_id === warning.incident_id,
    );
    if (!incident) {
      throw new Error(
        `Route warning references an unknown incident: ${warning.incident_id}`,
      );
    }
    if (
      warning.rule_id !== null &&
      warning.rule_id !== incident.classification.rule_id
    ) {
      throw new Error(
        `Route warning rule does not match incident: ${warning.incident_id}`,
      );
    }
  }
}
