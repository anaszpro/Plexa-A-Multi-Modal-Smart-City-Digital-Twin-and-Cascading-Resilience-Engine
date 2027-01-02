import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { syntheticRouteFixtureSchema } from "@/services/routes/schema";

const fixtureFile = new URL(
  "../src/features/integration-demo/fixtures/cascading_route.synthetic.json",
  import.meta.url,
);

/** The made-up answer: a street of 100 m with a warning, and a way around it of 125 m. */
export function getExample() {
  const { response } = syntheticRouteFixtureSchema.parse(
    JSON.parse(readFileSync(fixtureFile, "utf8")),
  );
  assert.ok(response.route_found);
  return response;
}
