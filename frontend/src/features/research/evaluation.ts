import type { Evaluations } from "@/services/evaluations/schema";

/*
 * Turns the rows of the backend into what the page shows. Every number comes from the
 * backend. Only the names, the order and the colours are chosen here.
 */

const ROAD_SCALED = "B2_road_scaled";
const LIGHTGBM = "B3_gradient_boosted";

/** The three ways to estimate traffic, in the order of the bars. */
export const MODELS = [
  {
    id: "B1_global",
    name: "Global baseline",
    explanation: "typical traffic of all roads at this weekday and hour",
    color: "var(--color-model-global)",
  },
  {
    id: ROAD_SCALED,
    name: "Road-scaled baseline",
    explanation: "typical traffic of similar roads, adjusted to earlier counts",
    color: "var(--color-model-road-scaled)",
  },
  {
    id: LIGHTGBM,
    name: "LightGBM",
    explanation: "a model trained on road, calendar and earlier traffic data",
    color: "var(--color-model-lightgbm)",
  },
] as const;

/** The question at the top of the page is about unseen roads, so this test answers it. */
export const MAIN_TEST = "unseen_roads";

const TEST_NAMES: Record<string, string> = {
  within_road: "Held-out days",
  [MAIN_TEST]: "Unseen roads",
  time: "Later years",
  season_transfer: "Season transfer",
};

export type Interval = [lowest: number, highest: number];

/**
 * The test whose model makes the traffic estimates on the map. Every test trains its own
 * model, so this is usually not the model of the main figure. Null if the backend does not
 * name it.
 */
export function getTestBehindMap({ served_scenario: id }: Evaluations) {
  return id ? { id, name: TEST_NAMES[id] ?? id } : null;
}

/** LightGBM against the road-scaled baseline. Above 0, LightGBM has the lower error. */
export interface Improvement {
  amount: number;
  percent: number;
  /** The 95% confidence interval of the amount. */
  interval: Interval | null;
}

/** How the three models did in one test. */
export interface TestResult {
  id: string;
  name: string;
  /** What the test checks, in one sentence. */
  explanation: string | undefined;
  streetSegments: number;
  hourlyCounts: number;
  /** The mean absolute error of each model, in the order of MODELS. */
  errors: (number | null)[];
  /** How many percent of the measured values lie inside LightGBM's prediction interval. */
  coverage: number | null;
  improvement: Improvement | null;
}

export function getTestResults(evaluations: Evaluations): TestResult[] {
  const { all_models_metrics: rows, tests } = evaluations;

  return rows
    .filter(({ baseline }) => baseline === LIGHTGBM)
    .map(({ scenario, n_segments, n_rows, coverage_80 }) => ({
      id: scenario,
      name: TEST_NAMES[scenario] ?? scenario,
      explanation: tests[scenario],
      streetSegments: n_segments,
      hourlyCounts: n_rows,
      errors: MODELS.map(
        ({ id }) =>
          rows.find((row) => row.scenario === scenario && row.baseline === id)
            ?.mae ?? null,
      ),
      coverage: coverage_80 === null ? null : coverage_80 * 100,
      improvement: getImprovement(evaluations, scenario),
    }));
}

function getImprovement(
  { paired_comparison }: Evaluations,
  test: string,
): Improvement | null {
  const row = paired_comparison.find(
    ({ scenario, reference_baseline, candidate }) =>
      scenario === test &&
      reference_baseline === ROAD_SCALED &&
      candidate === LIGHTGBM,
  );
  if (!row) return null;

  const { ci95_lower: lowest, ci95_upper: highest } = row;
  return {
    amount: row.mae_improvement_b1_minus_b2,
    percent: row.mae_reduction_percent,
    interval: lowest === null || highest === null ? null : [lowest, highest],
  };
}

/** The share of measured values that the team wants inside the interval, in percent. */
export interface CoverageGoal {
  target: number;
  lowest: number;
  highest: number;
}

export function getCoverageGoal({
  benchmark_checks: { coverage_target, coverage_tolerance },
}: Evaluations): CoverageGoal {
  // Rounded, because 0.8 - 0.05 is 0.7500000000000001 for a computer.
  const toPercent = (share: number) => Math.round(share * 1000) / 10;
  return {
    target: toPercent(coverage_target),
    lowest: toPercent(coverage_target - coverage_tolerance),
    highest: toPercent(coverage_target + coverage_tolerance),
  };
}

export function meetsGoal(coverage: number, { lowest, highest }: CoverageGoal) {
  return coverage >= lowest && coverage <= highest;
}
