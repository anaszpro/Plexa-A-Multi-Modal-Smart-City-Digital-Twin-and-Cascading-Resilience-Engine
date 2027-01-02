import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findMainReason,
  getCostReduction,
  getLinkedReportIds,
  hasRoadWarning,
} from "@/services/routes/costs";
import {
  getClimateEstimates,
  getStreetTraffic,
} from "@/services/routes/estimates";
import {
  findRoadWarnings,
  getRouteCorners,
  getStreetLines,
} from "@/services/routes/geometry";
import type { FoundRoutes, RouteResponse } from "@/services/routes/schema";
import { getExample } from "./example-route.mts";

const noRoute: RouteResponse = {
  ...getExample(),
  route_found: false,
  changed_from_shortest: false,
  routes: { shortest: null, recommended: null },
};

function getCenter([[south, west], [north, east]]: [
  [number, number],
  [number, number],
]) {
  return [(south + north) / 2, (west + east) / 2];
}

describe("the costs of two routes", () => {
  it("compares the recommended route with the shortest one", () => {
    // From 275 to 143.75 equivalent metres
    assert.equal(getCostReduction(getExample()).toFixed(1), "47.7");
  });

  it("gives 0 instead of an error when the shortest route costs nothing", () => {
    const example = getExample();
    example.routes.shortest.routing_cost_m = 0;
    example.routes.recommended.routing_cost_m = 0;

    assert.equal(getCostReduction(example), 0);
  });

  it("sees a road warning on either route, and none without a route", () => {
    const example = getExample();
    assert.ok(hasRoadWarning(example));

    example.routes.shortest.penalties_m.road_warning = 0;
    assert.ok(!hasRoadWarning(example));
    assert.ok(!hasRoadWarning(noRoute));
  });

  it("names a report once, even if both routes pass it", () => {
    const example = getExample();
    example.routes.recommended.safety_warnings = [
      { incident_id: "demo:road-warning-001", rule_id: "S311-09" },
      { incident_id: "demo:road-warning-002", rule_id: null },
    ];

    assert.deepEqual(getLinkedReportIds(example), [
      "demo:road-warning-001",
      "demo:road-warning-002",
    ]);
    assert.deepEqual(getLinkedReportIds(noRoute), []);
  });

  it("finds the penalty that makes the biggest difference", () => {
    const example = getExample();
    const { shortest, recommended } = example.routes;
    assert.equal(findMainReason(example), "road_warning");

    shortest.penalties_m = { traffic: 80, missing_traffic: 7, road_warning: 0 };
    recommended.penalties_m = {
      traffic: 6,
      missing_traffic: 7,
      road_warning: 0,
    };
    assert.equal(findMainReason(example), "traffic");

    shortest.penalties_m = { traffic: 0, missing_traffic: 30, road_warning: 0 };
    recommended.penalties_m = {
      traffic: 6,
      missing_traffic: 0,
      road_warning: 0,
    };
    assert.equal(findMainReason(example), "missing_traffic");
  });

  it("finds no reason if the shortest route also has the lowest cost", () => {
    const example = getExample();
    example.changed_from_shortest = false;

    assert.equal(findMainReason(example), null);
  });
});

describe("the model estimates for the streets of a route", () => {
  it("lists each street with an estimate once, with its busiest section", () => {
    const { recommended } = getExample().routes;
    const [first, second] = recommended.geometry.features;
    first.properties.street = "OCEAN PARKWAY";
    first.properties.estimated_vehicles_per_hour = 43;
    second.properties.street = "OCEAN PARKWAY";
    second.properties.estimated_vehicles_per_hour = 653;

    assert.deepEqual(getStreetTraffic(recommended), [
      { street: "OCEAN PARKWAY", vehiclesPerHour: 653 },
    ]);
  });

  it("leaves out streets without an estimate, but keeps an estimate of 0", () => {
    assert.deepEqual(getStreetTraffic(getExample().routes.recommended), [
      { street: "Demo Bypass A", vehiclesPerHour: 0 },
    ]);
  });

  it("counts the road sections with a climate estimate on both routes", () => {
    assert.deepEqual(getClimateEstimates(getExample()), {
      sections: 3,
      estimatedSections: 2,
      streetsWithAlert: [],
      highestScore: 0.002,
    });
  });

  it("names a street with a climate alert once", () => {
    const example = getExample();
    for (const route of [example.routes.shortest, example.routes.recommended]) {
      for (const { properties } of route.geometry.features) {
        properties.street = "Demo Street";
        properties.climate_alert = true;
      }
    }

    const { streetsWithAlert } = getClimateEstimates(example);
    assert.deepEqual(streetsWithAlert, ["Demo Street"]);
  });

  it("gives no score if the climate model has no estimate", () => {
    const example = getExample();
    for (const route of [example.routes.shortest, example.routes.recommended]) {
      for (const { properties } of route.geometry.features) {
        properties.climate_alert = null;
        properties.climate_flood_report_score = null;
      }
    }

    const { estimatedSections, highestScore } = getClimateEstimates(example);
    assert.equal(estimatedSections, 0);
    assert.equal(highestScore, null);
  });
});

describe("the routes on the map", () => {
  it("puts latitude first, also for a street in several parts", () => {
    const [street] = getExample().routes.shortest.geometry.features;
    street.geometry = {
      type: "MultiLineString",
      coordinates: [
        [
          [-73.97, 40.64],
          [-73.96, 40.65],
        ],
        [
          [-73.95, 40.66],
          [-73.94, 40.67],
        ],
      ],
    };

    assert.deepEqual(getStreetLines(street), [
      [
        [40.64, -73.97],
        [40.65, -73.96],
      ],
      [
        [40.66, -73.95],
        [40.67, -73.94],
      ],
    ]);
  });

  it("shows one warning in the middle of the street, even if both routes use it", () => {
    const { routes, ...rest } = getExample();
    const sameRoute: FoundRoutes = {
      ...rest,
      routes: { shortest: routes.shortest, recommended: routes.shortest },
    };
    const warnings = findRoadWarnings(sameRoute);

    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].street, "Demo Street");
    const [longitudes, latitudes] = [0, 1].map((axis) =>
      (
        routes.shortest.geometry.features[0].geometry.coordinates as number[][]
      ).map((position) => position[axis]),
    );
    assert.equal(warnings[0].position[0], (latitudes[0] + latitudes[1]) / 2);
    assert.equal(warnings[0].position[1], (longitudes[0] + longitudes[1]) / 2);
  });

  it("makes room for both routes without moving the middle of the map", () => {
    const example = getExample();
    const { origin, destination } = example;
    const before = getRouteCorners(origin, destination, null);
    const after = getRouteCorners(origin, destination, example);

    const highestPoint = Math.max(
      ...example.routes.recommended.geometry.features
        .flatMap(getStreetLines)
        .flat()
        .map(([latitude]) => latitude),
    );
    assert.ok(before[1][0] < highestPoint);
    assert.ok(after[1][0] >= highestPoint);

    const [latitude, longitude] = getCenter(after);
    const [latitudeBefore, longitudeBefore] = getCenter(before);
    assert.ok(Math.abs(latitude - latitudeBefore) < 1e-9);
    assert.ok(Math.abs(longitude - longitudeBefore) < 1e-9);
  });
});
