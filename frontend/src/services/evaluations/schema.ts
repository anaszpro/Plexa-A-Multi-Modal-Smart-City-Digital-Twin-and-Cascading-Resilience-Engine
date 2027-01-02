import { z } from "zod";

/*
 * The answer to GET /evaluations: the result files of the mobility model, row by row, with
 * the column names that the files already have. The page does not need every column, and it
 * ignores the others.
 */

/** A row of all_models_metrics.csv: how one model did in one test. */
const modelResultSchema = z.object({
  /** The test, for example "unseen_roads". */
  scenario: z.string(),
  /** The model, for example "B3_gradient_boosted". */
  baseline: z.string(),
  /** How many hourly traffic counts the test uses. */
  n_rows: z.number(),
  n_segments: z.number(),
  /** The mean absolute error. */
  mae: z.number(),
  /** The share of the measured values inside the 80% interval, from 0 to 1. */
  coverage_80: z.number().nullable(),
});

/** A row of paired_comparison.csv: LightGBM against one baseline in one test. */
const comparisonSchema = z.object({
  scenario: z.string(),
  reference_baseline: z.string(),
  candidate: z.string(),
  /** The error of the baseline minus the error of LightGBM. Above 0, LightGBM is better. */
  mae_improvement_b1_minus_b2: z.number(),
  mae_reduction_percent: z.number(),
  /** The 95% confidence interval of the improvement. */
  ci95_lower: z.number().nullable(),
  ci95_upper: z.number().nullable(),
});

/** benchmark_checks.json: what the team agreed on before the model was tested. */
const benchmarkChecksSchema = z.object({
  coverage_target: z.number(),
  coverage_tolerance: z.number(),
});

export const evaluationsSchema = z.object({
  model_version: z.string(),
  /** The unit of every error, for example "vehicles per hour". */
  unit: z.string(),
  /** One sentence that explains each test. */
  tests: z.record(z.string(), z.string()),
  /** Every test trains its own model. The model of this test feeds the map. */
  served_scenario: z.string().nullish(),
  all_models_metrics: z.array(modelResultSchema),
  paired_comparison: z.array(comparisonSchema),
  benchmark_checks: benchmarkChecksSchema,
});

export type Evaluations = z.infer<typeof evaluationsSchema>;
