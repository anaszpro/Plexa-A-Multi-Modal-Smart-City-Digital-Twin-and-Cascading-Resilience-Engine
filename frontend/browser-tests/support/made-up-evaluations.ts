import type { Evaluations } from "@/services/evaluations/schema";

/**
 * Made-up evaluation results in the format of GET /evaluations. The numbers are small and
 * round, so nobody can take them for results of the real model.
 */
const TESTS = [
  {
    id: "within_road",
    counts: 1000,
    segments: 10,
    errors: { B1_global: 40, B2_road_scaled: 20, B3_gradient_boosted: 10 },
    coverage: 0.8,
    interval: [8, 12],
  },
  {
    id: "unseen_roads",
    counts: 2000,
    segments: 20,
    errors: { B1_global: 40, B2_road_scaled: 20, B3_gradient_boosted: 15 },
    coverage: 0.6,
    interval: [2, 8],
  },
  {
    id: "time",
    counts: 3000,
    segments: 30,
    errors: { B1_global: 40, B2_road_scaled: 20, B3_gradient_boosted: 22 },
    coverage: 0.5,
    interval: [-3, -1],
  },
  {
    id: "season_transfer",
    counts: 400,
    segments: 4,
    errors: { B1_global: 40, B2_road_scaled: 20, B3_gradient_boosted: 12 },
    coverage: 0.9,
    interval: [-1.5, 12],
  },
];

/** A new copy each time, so a test can change the results without touching the others. */
export function getMadeUpEvaluations(): Evaluations {
  return {
    model_version: "made_up_v0",
    unit: "vehicles per hour",
    tests: Object.fromEntries(
      TESTS.map(({ id }) => [id, `Made-up explanation of ${id}.`]),
    ),
    all_models_metrics: TESTS.flatMap(
      ({ id, counts, segments, errors, coverage }) =>
        Object.entries(errors).map(([model, mae]) => ({
          scenario: id,
          baseline: model,
          n_rows: counts,
          n_segments: segments,
          mae,
          coverage_80: model === "B3_gradient_boosted" ? coverage : 0.8,
        })),
    ),
    paired_comparison: TESTS.flatMap(({ id, errors, interval }) =>
      (["B1_global", "B2_road_scaled"] as const).map((reference) => {
        const improvement = errors[reference] - errors.B3_gradient_boosted;
        return {
          scenario: id,
          reference_baseline: reference,
          candidate: "B3_gradient_boosted",
          mae_improvement_b1_minus_b2: improvement,
          mae_reduction_percent: (improvement / errors[reference]) * 100,
          ci95_lower: interval[0],
          ci95_upper: interval[1],
        };
      }),
    ),
    served_scenario: "time",
    benchmark_checks: { coverage_target: 0.8, coverage_tolerance: 0.05 },
  };
}
