import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { fetchEvaluations } from "@/services/evaluations/api";
import { fetchIncident, fetchIncidents } from "@/services/incidents/api";
import { fetchEndpointCandidates, fetchRoute } from "@/services/routes/api";
import { getMadeUpEvaluations } from "../browser-tests/support/made-up-evaluations.ts";

const HOUR = "2021-09-02T02:00:00Z";

const emptyIncidentPage = {
  schema_id: "plexa.incidents.response.v0.1.0",
  scenario_id: "ida",
  as_of_utc: HOUR,
  display_timezone: "America/New_York",
  pagination: { offset: 0, limit: 200, total: 0, next_offset: null },
  incidents: [],
};

function answerWith(answer: unknown) {
  const fetchMock = mock.method(globalThis, "fetch", async () =>
    Response.json(answer),
  );
  return () => {
    const [address, options] = fetchMock.mock.calls[0].arguments as unknown as [
      string,
      RequestInit,
    ];
    const url = new URL(address, "http://localhost");
    return {
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      ...(options.body && {
        method: options.method,
        body: JSON.parse(String(options.body)),
      }),
    };
  };
}

afterEach(() => mock.restoreAll());

// These names and values are the contract with the service in backend/src/plexa/cascading.
describe("requests to the backend", () => {
  it("asks for one page of incidents at a replay hour", async () => {
    const sentRequest = answerWith(emptyIncidentPage);
    await fetchIncidents("ida", HOUR, 400);

    assert.deepEqual(sentRequest(), {
      path: "/api/v1/incidents",
      query: { scenario: "ida", as_of_utc: HOUR, limit: "200", offset: "400" },
    });
  });

  it("asks for a single incident by its ID", async () => {
    const sentRequest = answerWith(emptyIncidentPage);
    const incident = await fetchIncident("ida", HOUR, "nyc_311:1");

    assert.equal(incident, null);
    assert.equal(sentRequest().query.incident_id, "nyc_311:1");
  });

  it("asks for the road points near a pin", async () => {
    const sentRequest = answerWith({
      schema_id: "plexa.endpoint_candidates.response.v0.1.0",
      role: "origin",
      pin: { latitude: 40.68, longitude: -73.95 },
      candidates: [],
    });
    await fetchEndpointCandidates(40.68, -73.95, "origin");

    assert.deepEqual(sentRequest(), {
      path: "/api/v1/endpoint-candidates",
      query: {
        latitude: "40.68",
        longitude: "-73.95",
        role: "origin",
        limit: "5",
      },
    });
  });

  it("asks for two routes between two nodes, without names or positions", async () => {
    const startAt = { latitude: 40.644376, longitude: -73.971798 };
    const origin = { node_id: "0018022", node_level: "M", ...startAt };
    const destination = { ...origin, node_id: "9033797" };
    const sentRequest = answerWith({
      schema_version: "plexa.route.response.v0.1.0",
      scenario_id: "ida",
      as_of_utc: HOUR,
      target_start_utc: HOUR,
      target_end_utc: "2021-09-02T03:00:00Z",
      display_timezone: "America/New_York",
      road_access: "Ordinary roads + mapped U-turns",
      origin,
      destination,
      climate_road_statuses: {},
      route_found: false,
      changed_from_shortest: false,
      routes: { shortest: null, recommended: null },
    });
    await fetchRoute({
      scenarioId: "ida",
      asOfUtc: HOUR,
      origin: { ...origin, label: "East 8 Street" } as typeof origin,
      destination,
    });

    assert.deepEqual(sentRequest(), {
      path: "/api/v1/routes",
      query: {},
      method: "POST",
      body: {
        scenario: "ida",
        as_of_utc: HOUR,
        origin: { node_id: "0018022", node_level: "M" },
        destination: { node_id: "9033797", node_level: "M" },
      },
    });
  });

  it("asks for the evaluation results and ignores columns it does not need", async () => {
    const expected = getMadeUpEvaluations();
    const [firstRow, ...otherRows] = expected.all_models_metrics;
    const sentRequest = answerWith({
      ...expected,
      all_models_metrics: [
        { ...firstRow, rmse: 50, raw_quantile_crossing_fraction: null },
        ...otherRows,
      ],
    });

    assert.deepEqual(await fetchEvaluations(), expected);
    assert.deepEqual(sentRequest(), { path: "/api/v1/evaluations", query: {} });
  });
});
