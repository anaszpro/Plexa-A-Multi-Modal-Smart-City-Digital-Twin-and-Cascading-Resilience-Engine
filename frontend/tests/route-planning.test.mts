import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkRoadPoints,
  createEndpoint,
} from "@/features/route-intelligence/route-planning";

function roadPoint(node_id: string, distance_from_pin_m: number) {
  return {
    node_id,
    node_level: "M",
    distance_from_pin_m,
    outgoing_connections: 2,
    incoming_connections: 2,
    latitude: 40.64,
    longitude: -73.97,
  };
}

describe("picking a road point on the map", () => {
  it("keeps the road points up to 250 m away, nearest first", () => {
    const search = checkRoadPoints(
      [roadPoint("a", 12), roadPoint("b", 250), roadPoint("c", 250.1)],
      null,
    );

    assert.ok(search.found);
    assert.deepEqual(
      search.nearby.map(({ node_id }) => node_id),
      ["a", "b"],
    );
  });

  it("refuses a click that is too far from any road, like one in the harbor", () => {
    const search = checkRoadPoints([roadPoint("a", 1_934)], null);

    assert.ok(!search.found);
    assert.match(search.problem, /no road within 250 m/);
  });

  it("refuses the road point that is already the other end", () => {
    const start = roadPoint("a", 12);
    const search = checkRoadPoints([start, roadPoint("b", 80)], start);

    assert.ok(!search.found);
    assert.match(search.problem, /same road point/);
  });

  it("accepts the same node on another level, for example on a bridge", () => {
    const start = roadPoint("a", 12);
    const bridge = { ...start, node_level: "N" };

    assert.ok(checkRoadPoints([bridge], start).found);
  });

  it("names the point after its distance from the click", () => {
    assert.deepEqual(createEndpoint(roadPoint("a", 22.6)), {
      node_id: "a",
      node_level: "M",
      latitude: 40.64,
      longitude: -73.97,
      label: "Nearest road · 23 m away",
    });
  });
});
