import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { unpackCityMap, unpackLine } from "@/components/maps/city-map-data";
import { BOROUGHS, CITY_BOUNDS } from "@/components/maps/places";

const mapFile = new URL("../public/data/nyc-map.json", import.meta.url);

type Position = [latitude: number, longitude: number];

function isInsideCity([latitude, longitude]: Position) {
  const [[south, west], [north, east]] = CITY_BOUNDS;
  return (
    latitude >= south &&
    latitude <= north &&
    longitude >= west &&
    longitude <= east
  );
}

describe("the drawn city map", () => {
  it("adds up the steps of a packed line", () => {
    // One point at 40.64 north and 73.97 west, then 10 units east and 20 units south.
    assert.deepEqual(unpackLine([-7_397_000, 4_064_000, 10, -20]), [
      [40.64, -73.97],
      [40.6398, -73.9699],
    ]);
  });

  it("has boroughs, highways and streets, and all of them lie in the city", () => {
    const city = unpackCityMap(JSON.parse(readFileSync(mapFile, "utf8")));
    assert.ok(city.water.length > 0);
    assert.ok(city.surroundings.length > 0);

    for (const lines of [
      city.boroughs.flat(),
      city.highways,
      city.majorStreets,
      city.streets,
    ]) {
      assert.ok(lines.length > 0);
      assert.ok(lines.every((line) => line.length >= 2));
      assert.ok(lines.flat().every((point) => isInsideCity(point as Position)));
    }
  });
});

describe("the boroughs", () => {
  it("lie in the city, and each name stands inside its borough", () => {
    assert.equal(BOROUGHS.length, 5);

    for (const { name, labelAt, bounds } of BOROUGHS) {
      const [[south, west], [north, east]] = bounds as [Position, Position];
      const [latitude, longitude] = labelAt as Position;

      assert.ok(isInsideCity([south, west]), name);
      assert.ok(isInsideCity([north, east]), name);
      assert.ok(latitude > south && latitude < north, name);
      assert.ok(longitude > west && longitude < east, name);
    }
  });
});
