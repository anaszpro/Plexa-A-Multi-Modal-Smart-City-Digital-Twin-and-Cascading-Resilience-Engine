import type { FoundRoutes, Route } from "./schema";

/**
 * The streets of a route that have a traffic estimate, in driving order. The network splits
 * a street into sections with their own estimates. The busiest section counts.
 */
export function getStreetTraffic({ geometry }: Route) {
  const streets = new Map<string, number>();

  for (const { properties } of geometry.features) {
    const { street, estimated_vehicles_per_hour: estimate } = properties;
    if (estimate === null) continue;
    streets.set(street, Math.max(estimate, streets.get(street) ?? 0));
  }
  return Array.from(streets, ([street, vehiclesPerHour]) => ({
    street,
    vehiclesPerHour,
  }));
}

/** What the climate model says about the road sections of both routes. */
export function getClimateEstimates({ routes }: FoundRoutes) {
  // Both routes can use the same section. The Map keeps it once.
  const sections = new Map(
    [routes.shortest, routes.recommended]
      .flatMap(({ geometry }) => geometry.features)
      .map(({ properties }) => [properties.lion_segment_id, properties]),
  );
  const estimated = [...sections.values()].filter(
    ({ climate_alert }) => climate_alert !== null,
  );
  const scores = estimated.flatMap(
    ({ climate_flood_report_score: score }) => score ?? [],
  );

  return {
    sections: sections.size,
    estimatedSections: estimated.length,
    /** The streets with an alert, each name once. */
    streetsWithAlert: [
      ...new Set(
        estimated
          .filter(({ climate_alert }) => climate_alert)
          .map(({ street }) => street),
      ),
    ],
    highestScore: scores.length > 0 ? Math.max(...scores) : null,
  };
}
