import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { fetchIdaIncident, fetchIdaIncidents } from "@/services/incidents/api";
import { fetchEndpointCandidates } from "@/services/routes/api";

const HOUR = "2021-09-02T02:00:00Z";

const emptyIncidentPage = {
  schema_id: "plexa.incidents.response.v0.1.0",
  scenario_id: "ida",
  as_of_utc: HOUR,
  display_timezone: "America/New_York",
  pagination: { offset: 0, limit: 20, total: 0, next_offset: null },
  incidents: [],
};

function answerWith(answer: unknown) {
  const fetchMock = mock.method(globalThis, "fetch", async () =>
    Response.json(answer),
  );
  return () => {
    const [address] = fetchMock.mock.calls[0].arguments as unknown as [string];
    const url = new URL(address, "http://localhost");
    return {
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
    };
  };
}

afterEach(() => mock.restoreAll());

// These names and values are the contract with the service in backend/src/plexa/cascading.
describe("requests to the backend", () => {
  it("asks for one page of incidents at a replay hour", async () => {
    const sentRequest = answerWith(emptyIncidentPage);
    await fetchIdaIncidents(HOUR, 40);

    assert.deepEqual(sentRequest(), {
      path: "/api/v1/incidents",
      query: { scenario: "ida", as_of_utc: HOUR, limit: "20", offset: "40" },
    });
  });

  it("asks for a single incident by its ID", async () => {
    const sentRequest = answerWith(emptyIncidentPage);
    const incident = await fetchIdaIncident(HOUR, "nyc_311:1");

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
});
