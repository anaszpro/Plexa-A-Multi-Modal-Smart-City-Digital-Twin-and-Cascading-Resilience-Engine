import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { getCostReduction, hasRoadWarning } from "@/services/routes/costs";
import {
  findRoadWarnings,
  getRouteCorners,
  getStreetLines,
} from "@/services/routes/geometry";
import {
  type FoundRoutes,
  type RouteResponse,
  syntheticRouteFixtureSchema,
} from "@/services/routes/schema";

const fixtureFile = new URL(
  "../src/features/integration-demo/fixtures/cascading_route.synthetic.json",
  import.meta.url,
);

/** The made-up answer: a street of 100 m with a warning, and a way around it of 125 m. */
function getExample() {
  const { response } = syntheticRouteFixtureSchema.parse(
    JSON.parse(readFileSync(fixtureFile, "utf8")),
  );
  assert.ok(response.route_found);
  return response;
}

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
